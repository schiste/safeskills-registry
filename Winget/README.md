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
  --installer-sha256 <installer-sha256>
```

That command writes a version directory under `Winget/manifests/` with:

- `<PackageIdentifier>.yaml`
- `<PackageIdentifier>.locale.en-US.yaml`
- `<PackageIdentifier>.installer.yaml`

By default, the generator derives the Windows asset URL from [../infra/release-metadata.json](../infra/release-metadata.json) and the package version. Override it with `--installer-url` if your release asset location differs.

If the Windows package layout changes, set `--relative-file-path` to the executable path inside the ZIP.
