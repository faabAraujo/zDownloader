---
trigger: always_on
---

# Regra Obrigatória de Nova Versão, README e Auto-Updater — zDownloader

Sempre que houver uma **nova versão ou atualização** do **zDownloader**, execute **obrigatoriamente** todos os passos abaixo na ordem:

1. **Sincronizar a versão `<X.Y.Z>` nos 4 arquivos de código:**
   - `package.json` (`"version"`)
   - `src-tauri/tauri.conf.json` (`"version"`)
   - `src-tauri/Cargo.toml` (`version`)
   - `src/lib/updater.ts` (`APP_VERSION`)

2. **Atualizar obrigatoriamente o `README.md`:**
   - Atualizar a linha `**Versão atual:** \`v<X.Y.Z>\`` no topo do `README.md`.
   - Adicionar a nova entrada `### \`v<X.Y.Z>\` — YYYY-MM-DD` no topo da seção **Histórico de Versões** descrevendo as mudanças feitas.

3. **Validar build antes de commitar:**
   ```powershell
   npm run build
   cargo check --manifest-path src-tauri/Cargo.toml
   ```

4. **Nunca remover ou sobrescrever** `plugins.updater.pubkey`, `plugins.updater.endpoints` (`faabAraujo/zDownloader`) nem `plugins.updater.windows.installMode: "quiet"` em `src-tauri/tauri.conf.json`.

5. **Commitar, criar a tag SemVer e subir no repositório** para disparar `.github/workflows/release.yml` (que compila, valida SHA-256 dos binários, assina o instalador NSIS, gera `latest.json` e publica o Release):
   ```powershell
   git add -A
   git commit -m "chore(release): v<X.Y.Z>"
   git tag v<X.Y.Z>
   git push origin main --tags
   ```
