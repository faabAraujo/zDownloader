; Tema Escuro Oficial do Instalador zDownloader — Monolito Noir + Solar Yellow
; Canvas: #0C0C0C | Panel: #131315 | Track: #1D1C21 | Accent: #F5C428
; Text Primary: #FBFBFB | Text Secondary: #A6A6A6

!define MUI_BGCOLOR "0C0C0C"
!define MUI_TEXTCOLOR "FBFBFB"
!define MUI_FORCECLASSICCONTROLS
!define MUI_FINISHPAGE_LINK_COLOR "F5C428"
!define MUI_HEADERIMAGE_RIGHT
!define MUI_CUSTOMFUNCTION_GUIINIT ZDownloaderDarkGuiInit

; Lista de detalhes da instalacao (texto branco nitido sobre fundo elevado Monolito Noir)
InstallColors FBFBFB 131315
InstProgressFlags smooth

Function ZDownloaderDarkGuiInit
  ; 1. Barra de titulo escura nativa no Windows 10/11 (DWMWA_USE_IMMERSIVE_DARK_MODE = 20)
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 20, *i 1, i 4)'
  ; 2. Cantos arredondados nativos no Windows 11 (DWMWA_WINDOW_CORNER_PREFERENCE = 33, DWMWCP_ROUND = 2)
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'

  ; IMPORTANTE: SetCtlColors no NSIS usa hex RRGGBB SEM prefixo 0x!
  SetCtlColors $HWNDPARENT FBFBFB 0C0C0C

  ; Cabecalho (1034 = fundo, 1037 = titulo, 1038 = subtitulo)
  GetDlgItem $0 $HWNDPARENT 1034
  SetCtlColors $0 FBFBFB 0C0C0C
  GetDlgItem $0 $HWNDPARENT 1037
  SetCtlColors $0 FBFBFB 0C0C0C
  GetDlgItem $0 $HWNDPARENT 1038
  SetCtlColors $0 A6A6A6 0C0C0C

  ; Rodape / marca d'agua (1028) em Solar Yellow #F5C428
  GetDlgItem $0 $HWNDPARENT 1028
  SetCtlColors $0 F5C428 0C0C0C

  ; Botoes principais com estilo escuro arredondado nativo do Windows 11 (1=Avancar/Instalar, 2=Cancelar, 3=Voltar)
  GetDlgItem $0 $HWNDPARENT 1
  System::Call 'uxtheme::SetWindowTheme(p $0, w "DarkMode_Explorer", w "")'
  GetDlgItem $0 $HWNDPARENT 2
  System::Call 'uxtheme::SetWindowTheme(p $0, w "DarkMode_Explorer", w "")'
  GetDlgItem $0 $HWNDPARENT 3
  System::Call 'uxtheme::SetWindowTheme(p $0, w "DarkMode_Explorer", w "")'
FunctionEnd

; Personaliza a barra de progresso e o botao de detalhes na pagina de instalacao
!macro NSIS_HOOK_PREINSTALL
  FindWindow $0 "#32770" "" $HWNDPARENT
  ; Barra de progresso (1004): desativa tema padrao para aplicar Solar Yellow #F5C428 sobre trilha escura #1D1C21
  ; (COLORREF Win32 usa formato BGR: #F5C428 -> 0x28C4F5 | #1D1C21 -> 0x211C1D)
  GetDlgItem $1 $0 1004
  System::Call 'uxtheme::SetWindowTheme(p $1, w "", w "")'
  SendMessage $1 0x0409 0 0x28C4F5
  SendMessage $1 0x2001 0 0x211C1D
  ; Botao "Mostrar detalhes" (1027) com tema escuro arredondado
  GetDlgItem $1 $0 1027
  System::Call 'uxtheme::SetWindowTheme(p $1, w "DarkMode_Explorer", w "")'
!macroend
