# Change Log

All notable changes to the O360 SAST extension will be documented in this file.

## [1.1.15] - 2026-12-18

### Fixed
- Symbolic links are no longer followed when a project is packed for scanning. A link inside the project, to a file or to a folder, is left out, and only files that really lie inside the folder you scan are sent. Before, a link was packed with the content it pointed to, also when that content was outside the project.
- Scan File on a symbolic link shows a message and sends nothing.

## [1.1.14] - 2026-11-29

### Fixed
- The Security Findings view and the scan summary list Critical findings first. They were shown after Medium.
- A finding marked as false positive stays hidden in later scans. It came back with the next scan.
- Suppressed findings are matched the same way on Windows, macOS and Linux, so a shared `.SASTO360/sastIgnore` file works for the whole team. Findings that share one position can be suppressed one by one.
- The Quick Fix menu shows plain action names. The icon codes were displayed as text.
- The hover summary shows its shield icon, and the title of a finding is shown once when the description repeats it.

### Changed
- The Endpoint setting and the README describe the server address as the address you open the dashboard with. The earlier example with port 1800 does not apply to current servers.
- The README has a section for servers with an internal certificate, a table for common messages and new screenshots taken on Windows.

## [1.1.13] - 2026-10-02

### Fixed
- A refused access token no longer looks like an endless scan or a network problem. The extension now checks the token before it zips and uploads anything, and tells you exactly what is wrong: the token expired (with the date), it was revoked or belongs to another server, or the server licence is not active, together with the steps to generate a new token.
- An untrusted server certificate (self-signed or internal CA, normal for on-premise instances) is explained and points to the "O360: Allow Self Signed Certs" setting instead of a raw TLS error.
- A server that cannot be reached at all (wrong endpoint, VPN down, proxy closing the connection) is reported within seconds instead of after a long wait.
- The status bar no longer stays on "Scanning..." after a scan has failed or was cancelled.
- Fixed the garbled arrow in the Access Token setting description.

## [1.1.12] - 2026-05-03

### Fixed
- Eliminated 1-hour silent hang after upload-drop when using an External token. Previously, if the upload connection dropped mid-flight, the plugin would fall back to polling the dashboard for the project's completion — but External tokens get 403 on `/Project` listing, so the poll could never succeed and timed out after 1h with `UPLOAD_DROPPED`. The plugin now detects this case up front and returns a clear, actionable error immediately ("Upload connection dropped and dashboard polling is not available for this token..."), instead of silently waiting an hour.
- The pre-check is fast (single GET, 15s timeout) and only runs in the recovery path, so normal scans are unaffected.

## [1.1.11] - 2026-04-14

### Added
- Background update check on activation. The extension now polls the GitHub release feed once per day and prompts you when a new version is available, independent of the marketplace. Useful in air-gapped or proxied environments where marketplace auto-updates are blocked.

## [1.1.10] - 2026-04-14

### Fixed
- Resolved "socket hang up" errors during long scans: the upload now uses a keep-alive HTTPS agent, and the plugin transparently waits for the server to finish when the upload connection drops mid-flight (the scan continues server-side). No more failed scans on flaky networks or proxies with short idle timeouts.

## [1.0.0] - 2026-03-10

### Added
- Dedicated sidebar panel with vulnerability tree view (grouped by severity, file, and finding)
- Six code actions: Fix Recommendation, Explain Vulnerability, View References, Suppress, Mark as False Positive, Clear All
- Rich WebView detail panel with tabbed UI (Vulnerability Details, How to Fix, References)
- Hover provider showing inline vulnerability summary with action links
- File-level scanning via right-click context menu
- Auto-scan on save (configurable in settings)
- Dependency scanning (SCA) toggle
- License compliance scanning toggle
- Malware detection scanning toggle
- Native VS Code progress notifications with cancellation support
- Status bar indicator showing scan status and finding count
- Output channel for scan logging and debugging
- False positive tracking with reason tags in `.SASTO360/sastIgnore`

### Changed
- Rebranded from "Offensive 360" to "O360 SAST"
- Updated settings namespace from `offensive.*` to `o360.*`
- Upgraded to TypeScript 5, axios 1.6, VS Code engine 1.75+
- Improved progress UX using VS Code native progress API
- Better error messages with quick-link to settings

### Fixed
- Numeric enum mapping from API (riskLevel and status returned as numbers)
- HTML entity decoding in vulnerability descriptions
- Escape sequence handling (`\r\n`) in API response text fields
- Deprecated `new Buffer()` constructor usage

## [0.2.0] - 2023-12-18

- Initial marketplace release
- Basic folder and workspace scanning
- Simple diagnostic display
- Get Help, Suppress, Clear All Errors code actions
