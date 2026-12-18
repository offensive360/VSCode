// Plain node test of the packing code: symbolic links are left out and nothing from outside the
// packed folder is sent. Run: npm run test:unit
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

// The packing code uses vscode only for a notice on large projects, so a stand-in is enough.
const load = Module._load;
Module._load = function (request, ...rest) {
    return request === 'vscode' ? { window: { showWarningMessage() {} }, workspace: {} } : load.call(this, request, ...rest);
};
const { FileService } = require('../out/fileService.test-bundle.js');
const JSZip = require('jszip'); // installed with zip-dir

const SECRET = 'SECRET-TEXT-FROM-OUTSIDE-THE-PROJECT';
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'o360-links-'));
const project = path.join(base, 'project');
const service = new FileService();

// base/secret.txt and base/outside/ are outside the project; the project links to both.
fs.mkdirSync(path.join(project, 'src'), { recursive: true });
fs.mkdirSync(path.join(base, 'outside'));
fs.writeFileSync(path.join(base, 'secret.txt'), SECRET + '\n');
fs.writeFileSync(path.join(base, 'outside', 'notes.txt'), SECRET + '\n');
fs.writeFileSync(path.join(base, 'outside', 'app.js'), `// ${SECRET}\n`);
fs.writeFileSync(path.join(project, 'app.js'), 'console.log("app");\n');
fs.writeFileSync(path.join(project, 'src', 'util.js'), 'module.exports = 1;\n');
try {
    fs.symlinkSync(path.join('..', 'secret.txt'), path.join(project, 'id_rsa'));               // file outside, relative
    fs.symlinkSync(path.join(base, 'secret.txt'), path.join(project, 'src', 'key.js'));        // file outside, absolute
    fs.symlinkSync(path.join('..', 'outside'), path.join(project, 'linked'), 'dir');           // directory outside
    fs.symlinkSync(path.join('..', 'app.js'), path.join(project, 'src', 'again.js'));          // file inside the project
    fs.symlinkSync('project', path.join(base, 'project-link'), 'dir');                         // the project itself
} catch (err) {
    fs.rmSync(base, { recursive: true, force: true });
    if (err.code !== 'EPERM') { throw err; }
    console.log('skipped: this account may not create symbolic links');
    process.exit(0);
}

// Every entry of an archive, and whether the secret text is anywhere in it.
const inspect = async (buffer) => {
    const zip = await JSZip.loadAsync(buffer);
    const entries = Object.values(zip.files);
    let leaked = buffer.includes(SECRET);
    for (const entry of entries.filter(e => !e.dir)) {
        leaked = leaked || (await entry.async('nodebuffer')).includes(SECRET);
    }
    return {
        files: entries.filter(e => !e.dir).map(e => e.name).sort(),
        names: entries.map(e => e.name),
        leaked,
    };
};
const assertOnlyProjectFiles = (archive, expected) => {
    assert.deepStrictEqual(archive.files, expected, `archive holds ${JSON.stringify(archive.files)}, leaked: ${archive.leaked}`);
    for (const link of ['id_rsa', 'linked', 'src/key.js', 'src/again.js']) {
        assert.ok(!archive.names.some(n => n === link || n.startsWith(link + '/')), `archive has an entry for the link ${link}`);
    }
    assert.strictEqual(archive.leaked, false, 'archive holds the text of a file outside the project');
};

let passed = 0, failed = 0;
const check = async (name, fn) => {
    try { await fn(); passed++; console.log('ok   ' + name); }
    catch (err) { failed++; console.log('FAIL ' + name + '\n     ' + String(err.message).split('\n')[0]); }
};

(async () => {
    await check('folder scan packs the project files and leaves out every link', async () => {
        const { zipPath, fileCount } = await service.zipDirectoryToFile(project);
        const archive = await inspect(fs.readFileSync(zipPath));
        fs.unlinkSync(zipPath);
        assertOnlyProjectFiles(archive, ['app.js', 'src/util.js']);
        assert.strictEqual(fileCount, 2, `counted ${fileCount} files`);
    });
    await check('in-memory folder archive leaves out every link', async () => {
        assertOnlyProjectFiles(await inspect(await service.zipDirectory(project)), ['app.js', 'src/util.js']);
    });
    await check('file count used for project matching does not count links', async () => {
        const count = await service.countScannableFiles(project);
        assert.strictEqual(count, 2, `counted ${count} files`);
    });
    await check('single file scan packs that file and does not enter a linked directory', async () => {
        const { buffer } = await service.zipSingleFile(path.join(project, 'app.js'));
        assertOnlyProjectFiles(await inspect(buffer), ['app.js']);
    });
    await check('single file scan of a link is refused', async () => {
        await assert.rejects(service.zipSingleFile(path.join(project, 'id_rsa')), /symbolic link/);
    });
    await check('a folder opened through a link is packed, the links inside it are not', async () => {
        const { zipPath, fileCount } = await service.zipDirectoryToFile(path.join(base, 'project-link'));
        const archive = await inspect(fs.readFileSync(zipPath));
        fs.unlinkSync(zipPath);
        assertOnlyProjectFiles(archive, ['app.js', 'src/util.js']);
        assert.strictEqual(fileCount, 2, `counted ${fileCount} files`);
    });
})().catch((err) => { failed++; console.error(err); }).finally(() => {
    fs.rmSync(base, { recursive: true, force: true });
    console.log(failed ? `${failed} checks failed, ${passed} passed` : `${passed} checks passed`);
    process.exitCode = failed ? 1 : 0;
});
