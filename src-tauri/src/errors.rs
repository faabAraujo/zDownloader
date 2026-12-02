/// Traduz erros técnicos do yt-dlp, FFmpeg, rede e sistema de arquivos para
/// mensagens claras em Português (BR) com orientação prática de como proceder.
pub fn translate_error(raw: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return "Não foi possível concluir a operação. Verifique sua conexão com a internet e tente novamente.".to_string();
    }

    let lower = trimmed.to_lowercase();

    // 1. Espaço em disco
    if lower.contains("no space left")
        || lower.contains("not enough space")
        || lower.contains("espaço insuficiente")
        || lower.contains("os error 112")
        || lower.contains("errno 28")
    {
        return "Espaço insuficiente no disco. Libere espaço ou escolha outra pasta de destino em Ajustes.".to_string();
    }

    // 2. Lock de cookies do navegador no Windows (Chrome/Edge/Brave)
    if lower.contains("could not copy")
        || lower.contains("cookie database")
        || lower.contains("failed to decrypt")
        || lower.contains("dpapi")
    {
        return "O navegador bloqueou o acesso aos cookies no Windows. Feche completamente o Chrome/Edge ou use o Firefox / arquivo cookies.txt em Ajustes → Cookies.".to_string();
    }

    // 3. Verificação anti-bot do YouTube
    if lower.contains("confirm you’re not a bot")
        || lower.contains("confirm you're not a bot")
        || lower.contains("not a bot")
    {
        return "O YouTube pediu verificação anti-bot. Vá em Ajustes → Cookies e ative o Firefox ou importe um arquivo cookies.txt para continuar.".to_string();
    }

    // 4. Restrição de idade (+18)
    if lower.contains("confirm your age")
        || lower.contains("age-restricted")
        || lower.contains("sign in to confirm your age")
        || lower.contains("inappropriate for some users")
    {
        return "Este vídeo tem restrição de idade (+18). Configure seus cookies em Ajustes → Cookies para conseguir baixar.".to_string();
    }

    // 5. Conteúdo exclusivo para membros
    if lower.contains("members-only")
        || lower.contains("members only")
        || lower.contains("join this channel")
        || lower.contains("channel's members")
    {
        return "Conteúdo exclusivo para membros do canal. Configure cookies de uma conta membro em Ajustes → Cookies.".to_string();
    }

    // 6. Vídeo ou playlist privada
    if lower.contains("private video")
        || lower.contains("this playlist is private")
        || lower.contains("playlist is private")
        || lower.contains("video is private")
    {
        return "Este vídeo ou playlist é privado. Se você tem permissão de acesso, configure seus cookies em Ajustes → Cookies.".to_string();
    }

    // 7. Bloqueio geográfico / direitos autorais
    if lower.contains("not available in your country")
        || lower.contains("blocked it in your country")
        || lower.contains("geo-restricted")
        || lower.contains("blocked it on copyright grounds")
        || lower.contains("copyright claim")
    {
        return "Este vídeo está bloqueado na sua região ou por direitos autorais na plataforma.".to_string();
    }

    // 8. Playlist inexistente ou vazia
    if lower.contains("playlist does not exist")
        || lower.contains("playlist not found")
        || lower.contains("the playlist does not exist")
    {
        return "Playlist não encontrada ou privada. Verifique se o link está correto e se a playlist está pública ou não listada.".to_string();
    }

    // 9. Vídeo indisponível / removido
    if lower.contains("video unavailable")
        || lower.contains("this video has been removed")
        || lower.contains("account associated with this video has been terminated")
        || lower.contains("uploader has closed their youtube account")
        || lower.contains("video is no longer available")
    {
        return "Este vídeo não está mais disponível ou foi removido pelo autor/plataforma.".to_string();
    }

    // 10. Transmissão ao vivo / estreia ainda não iniciada
    if lower.contains("live event will begin")
        || lower.contains("premieres in")
        || lower.contains("this live stream recording is not available")
    {
        return "Esta transmissão ao vivo ou estreia ainda não começou (ou a gravação não está disponível). Aguarde o término para baixar.".to_string();
    }

    // 11. Conteúdo protegido por DRM
    if lower.contains("drm protected") || lower.contains("this video is drm") || lower.contains("widevine") {
        return "Este conteúdo possui proteção DRM e não pode ser baixado pelo zDownloader.".to_string();
    }

    // 12. Limite de requisições (HTTP 429)
    if lower.contains("http error 429") || lower.contains("too many requests") || lower.contains("rate-limit") || lower.contains("rate limit") {
        return "Muitas requisições seguidas — a plataforma limitou temporariamente seu acesso (HTTP 429). Aguarde alguns minutos, reduza a quantidade de faixas ou use cookies em Ajustes.".to_string();
    }

    // 13. Acesso negado (HTTP 403)
    if lower.contains("http error 403") || lower.contains("403: forbidden") {
        return "Acesso negado pelo servidor (HTTP 403). Atualize o motor yt-dlp em Ajustes → Motor de extração e tente novamente.".to_string();
    }

    // 14. Não encontrado (HTTP 404)
    if lower.contains("http error 404") || lower.contains("404: not found") {
        return "Conteúdo não encontrado (HTTP 404). Verifique se o link foi copiado corretamente.".to_string();
    }

    // 15. Erro interno do servidor (HTTP 5xx)
    if lower.contains("http error 500")
        || lower.contains("http error 502")
        || lower.contains("http error 503")
        || lower.contains("http error 504")
    {
        return "Os servidores da plataforma estão instáveis no momento (erro 5xx). Aguarde alguns instantes e tente novamente.".to_string();
    }

    // 16. Login obrigatório (Instagram, Facebook, TikTok, X, etc.)
    if lower.contains("login required")
        || lower.contains("sign in")
        || lower.contains("logged-in")
        || lower.contains("instagram sent an empty media response")
        || lower.contains("there is no video in this post")
        || lower.contains("requested content is not available, rate-limit reached or login required")
    {
        return "Esta plataforma exige login para acessar este conteúdo. Configure seus cookies em Ajustes → Cookies (Firefox ou cookies.txt).".to_string();
    }

    // 17. URL não suportada
    if lower.contains("unsupported url") || lower.contains("is not a valid url") {
        return "Este link não é suportado ou está incompleto. Copie a URL completa do vídeo ou playlist e tente novamente.".to_string();
    }

    // 18. Formato / resolução indisponível
    if lower.contains("requested format is not available") || lower.contains("no video formats found") {
        return "A qualidade ou formato escolhido não está disponível para este vídeo. Escolha outra resolução e tente novamente.".to_string();
    }

    // 19. Erros de rede / DNS / Timeout
    if lower.contains("getaddrinfo failed")
        || lower.contains("temporary failure in name resolution")
        || lower.contains("failed to resolve")
        || lower.contains("network is unreachable")
        || lower.contains("connection refused")
        || lower.contains("connection reset")
        || lower.contains("connection aborted")
        || lower.contains("timed out")
        || lower.contains("timeout")
        || lower.contains("unable to download webpage")
    {
        return "Falha de conexão com a internet ou servidor indisponível. Verifique sua rede e tente novamente.".to_string();
    }

    // 20. Certificado SSL / TLS
    if lower.contains("certificate_verify_failed")
        || lower.contains("ssl:")
        || lower.contains("tls")
        || lower.contains("sslerror")
    {
        return "Erro de certificado de segurança (HTTPS/TLS). Verifique se a data/hora do Windows está correta ou se há VPN/proxy bloqueando a conexão.".to_string();
    }

    // 21. FFmpeg ausente ou erro de conversão
    if lower.contains("ffmpeg is not installed")
        || lower.contains("ffprobe and ffmpeg not found")
        || lower.contains("ffmpeg not found")
    {
        return "FFmpeg não foi encontrado no sistema. Reinstale o zDownloader para restaurar o FFmpeg embutido.".to_string();
    }
    if lower.contains("conversion failed") || lower.contains("postprocessing:") || lower.contains("ffmpeg exited with code") {
        return "Falha ao converter ou mesclar o arquivo no FFmpeg. Tente novamente ou selecione outro formato (ex.: MKV ou M4A).".to_string();
    }

    // 22. Permissões / Caminho muito longo no Windows
    if lower.contains("permission denied") || lower.contains("access is denied") || lower.contains("winerror 5") || lower.contains("errno 13") {
        return "Sem permissão para gravar na pasta de destino. Escolha outra pasta em Ajustes ou feche programas usando o arquivo.".to_string();
    }
    if lower.contains("file name too long")
        || lower.contains("filename or extension is too long")
        || lower.contains("winerror 206")
        || lower.contains("errno 36")
    {
        return "O caminho do arquivo ficou longo demais para o Windows. Escolha uma pasta de destino mais curta em Ajustes (ex.: C:\\Downloads).".to_string();
    }

    // 23. Se já estiver em português (erro interno do zDownloader), manter como está
    if lower.contains("cole uma url")
        || lower.contains("url inválida")
        || lower.contains("limite máximo")
        || lower.contains("verificação sha-256")
        || lower.contains("caminho inválido")
        || lower.contains("acesso restrito")
    {
        return trimmed.to_string();
    }

    // Fallback limpo: remove ruído técnico tipo "ERROR: [youtube] dQw4w9WgXcQ: "
    let cleaned = strip_yt_dlp_prefix(trimmed);
    format!(
        "Não foi possível concluir o download ({}). Tente novamente ou atualize o yt-dlp em Ajustes.",
        cleaned
    )
}

fn strip_yt_dlp_prefix(msg: &str) -> String {
    let mut s = msg.trim();
    if let Some(rest) = s.strip_prefix("ERROR:") {
        s = rest.trim();
    }
    if s.starts_with('[') {
        if let Some(end_bracket) = s.find(']') {
            let after_bracket = s[end_bracket + 1..].trim();
            if let Some(colon) = after_bracket.find(':') {
                let candidate = after_bracket[colon + 1..].trim();
                if !candidate.is_empty() {
                    return candidate.chars().take(180).collect();
                }
            }
            if !after_bracket.is_empty() {
                return after_bracket.chars().take(180).collect();
            }
        }
    }
    s.chars().take(180).collect()
}

#[cfg(test)]
mod tests {
    use super::translate_error;

    #[test]
    fn translates_common_youtube_and_system_errors() {
        assert!(translate_error("ERROR: [youtube] abc: Sign in to confirm you're not a bot")
            .contains("verificação anti-bot"));
        assert!(translate_error("ERROR: [youtube] abc: Private video").contains("privado"));
        assert!(translate_error("ERROR: [youtube] abc: Video unavailable").contains("não está mais disponível"));
        assert!(translate_error("ERROR: HTTP Error 429: Too Many Requests").contains("HTTP 429"));
        assert!(translate_error("ERROR: HTTP Error 403: Forbidden").contains("HTTP 403"));
        assert!(translate_error("ERROR: Unsupported URL: https://example.com").contains("não é suportado"));
        assert!(translate_error("ERROR: Unable to download webpage: <urlopen error [Errno 11001] getaddrinfo failed>")
            .contains("Falha de conexão"));
        assert!(translate_error("ERROR: No space left on device").contains("Espaço insuficiente"));
        assert!(translate_error("ERROR: Could not copy Chrome cookie database").contains("bloqueou o acesso aos cookies"));
        assert!(translate_error("ERROR: [youtube] xyz: Requested format is not available")
            .contains("qualidade ou formato"));
        assert!(translate_error("ERROR: Postprocessing: Conversion failed!").contains("FFmpeg"));
    }

    #[test]
    fn preserves_already_translated_internal_errors() {
        let msg = "Limite máximo de 50 itens por download de playlist.";
        assert_eq!(translate_error(msg), msg);
    }
}
