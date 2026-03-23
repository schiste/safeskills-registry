# Winget Manifests

Aescut's Winget support is generated at release time.

Important:

- WinGet manifests are YAML files that describe a Windows installer package.
- For Aescut, that should be a Windows release asset such as a ZIP containing `aescut-install.exe`.
- Do not point Winget manifests at npm tarballs. The Windows package should reference a stable Windows release asset.

Microsoft's documentation describes package manifests as YAML metadata for a Windows installer and notes that WinGet supports installer types including `ZIP` and `PORTABLE`. See Microsoft Learn:

- https://learn.microsoft.com/en-us/windows/package-manager/package/manifest
- https://learn.microsoft.com/en-us/windows/package-manager/winget/

Generate manifests with:

```bash
node infra/scripts/generate-winget-manifests.mjs \
  --package-version 0.1.0 \
  --installer-url https://github.com/schiste/safeskills-registry/releases/download/v0.1.0/aescut-install-windows-x64.zip \
  --installer-sha256 <installer-sha256>
```

That command writes a version directory under `Winget/manifests/` with:

- `<PackageIdentifier>.yaml`
- `<PackageIdentifier>.locale.en-US.yaml`
- `<PackageIdentifier>.installer.yaml`

If the Windows package layout changes, set `--relative-file-path` to the executable path inside the ZIP.
