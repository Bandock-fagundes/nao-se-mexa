; =====================================================================================================
;  NÃO SE MEXA! — instalador do Windows (NSIS 3, Modern UI 2 + nsDialogs), tema escuro do jogo.
;  Compilado por desktop/scripts/build-win.mjs com:
;    makensis -DVERSION=1.0.0 -DSRC=<win-unpacked> -DOUTFILE=<...exe> -DART=<art> -DAPPICON=<icon.ico> -DSIZE_KB=<n>
;  Todas as páginas são de janela inteira com arte própria (desktop/build/installer/art, gerada por make-art.py).
;  Sem compactadores/ofuscação: saída padrão do NSIS (LZMA sólido). Pronto para assinatura (!finalize / !uninstfinalize).
; =====================================================================================================
Unicode true
Target amd64-unicode                 ; o jogo é 64 bits; o instalador também
ManifestDPIAware true
ManifestSupportedOS all
SetCompressor /SOLID lzma
SetCompressorDictSize 64
RequestExecutionLevel user           ; instala no perfil do usuário: sem senha de administrador

!ifndef VERSION
  !define VERSION "1.1.0"
!endif
!ifndef SIZE_KB
  !define SIZE_KB 400000
!endif
!define APPNAME     "NÃO SE MEXA!"
!define APPID       "com.naosemexa.game"
!define PUBLISHER   "NÃO SE MEXA! Jogos"
!define EXE         "NaoSeMexa.exe"
!define UNEXE       "Desinstalar NaoSeMexa.exe"
!define UNKEY       "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"
!define REGKEY      "Software\NaoSeMexa"
!define USERDATA    "$APPDATA\NÃO SE MEXA!"   ; pasta de dados do Electron (= productName)
!define SITE        "https://nao-se-mexa-krxo.onrender.com"
; cores (BGR não: o NSIS usa RRGGBB)
!define C_BONE  "E8DCC4"
!define C_DIM   "B0A08C"
!define C_BG    "0A0505"
!define C_PANEL "0E0606"             ; mesma cor lisa pintada na arte por trás dos controles que mudam

Name "${APPNAME}"
Caption "${APPNAME} ${VERSION}"
UninstallCaption "${APPNAME} — desinstalar"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\NaoSeMexa"
InstallDirRegKey HKCU "${REGKEY}" "InstallDir"
BrandingText " "
ShowInstDetails nevershow
AutoCloseWindow true                 ; ao terminar, vai direto para a página final
ShowUninstDetails nevershow
AllowRootDirInstall false
SpaceTexts none

; ---- assinatura digital (opcional, quando houver certificado): build-win.mjs define SIGNCMD ----
!ifdef SIGNCMD
  !finalize '${SIGNCMD} "%1"'
  !uninstfinalize '${SIGNCMD} "%1"'
!endif

!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!include "WinMessages.nsh"

; ---- Modern UI ----
!define MUI_ICON   "${APPICON}"
!define MUI_UNICON "${ART}\uninstall.ico"
!define MUI_BGCOLOR   "${C_BG}"
!define MUI_TEXTCOLOR "${C_BONE}"
!define MUI_INSTFILESPAGE_COLORS "${C_BONE} ${C_PANEL}"
!define MUI_INSTFILESPAGE_PROGRESSBAR "smooth"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "${ART}\header.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "${ART}\header.bmp"
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "Tem certeza de que quer fugir da instalação?"
!define MUI_UNABORTWARNING
!define MUI_UNABORTWARNING_TEXT "Desistir de sair da mansão?"
!define MUI_CUSTOMFUNCTION_GUIINIT    ThemeGuiInit
!define MUI_CUSTOMFUNCTION_UNGUIINIT  un.ThemeGuiInit

Var Dlg
Var Bg
Var BgImg
Var DirEdit
Var DirSpace
Var RunBox
Var RunNow
Var WipeBox
Var WipeData
Var Scale2x
Var PageArt

; ---- páginas ----
Page custom WelcomeShow
Page custom NotesShow
Page custom DirShow DirLeave
!define MUI_PAGE_CUSTOMFUNCTION_SHOW InstFilesShow
!insertmacro MUI_PAGE_INSTFILES
Page custom FinishShow FinishLeave

UninstPage custom un.ConfirmShow un.ConfirmLeave
!define MUI_PAGE_CUSTOMFUNCTION_SHOW un.InstFilesShow
!insertmacro MUI_UNPAGE_INSTFILES
UninstPage custom un.FinishShow

!insertmacro MUI_LANGUAGE "PortugueseBR"

; textos da página de progresso e dos botões, em pt-BR temático
MiscButtonText "< Voltar" "Avançar >" "Fugir" "Fechar"
InstallButtonText "Instalar"
UninstallButtonText "Desinstalar"
CompletedText "As portas estão abertas."
UninstallText " "

; ---- metadados da versão (Propriedades → Detalhes do arquivo) ----
VIProductVersion "${VERSION}.0"
VIFileVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "CompanyName" "${PUBLISHER}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "FileDescription" "Instalador de ${APPNAME}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "LegalCopyright" "© 2026 ${PUBLISHER}"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "InternalName" "NaoSeMexa-Setup"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "OriginalFilename" "NaoSeMexa-Setup-${VERSION}.exe"
VIAddVersionKey /LANG=${LANG_PORTUGUESEBR} "Comments" "${SITE}"

; =====================================================================================================
;  Tema (compartilhado pelo instalador e pelo desinstalador)
; =====================================================================================================
!macro THEME_FUNCS UN PFX
  ; janela externa: fundo escuro na faixa dos botões, sem linhas nem marca
  Function ${UN}ThemeGuiInit
    SetCtlColors $HWNDPARENT ${C_BONE} ${C_BG}
    GetDlgItem $0 $HWNDPARENT 1028
    SetCtlColors $0 ${C_BG} ${C_BG}
    GetDlgItem $0 $HWNDPARENT 1256
    SetCtlColors $0 ${C_BG} ${C_BG}
    GetDlgItem $0 $HWNDPARENT 1035
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1045
    ShowWindow $0 ${SW_HIDE}
    ; escala do Windows: ≥ 132 DPI (≈ 137%) usa a arte 2x
    System::Call 'user32::GetDpiForWindow(p $HWNDPARENT) i .r0'
    ${If} $0 = 0
      System::Call 'user32::GetDC(p 0) p .r1'
      System::Call 'gdi32::GetDeviceCaps(p r1, i 88) i .r0'
      System::Call 'user32::ReleaseDC(p 0, p r1)'
    ${EndIf}
    ${If} $0 >= 132
      StrCpy $Scale2x "@2x"
    ${Else}
      StrCpy $Scale2x ""
    ${EndIf}
    ; arte das páginas em $PLUGINSDIR
    InitPluginsDir
    SetOutPath "$PLUGINSDIR"
    File "${ART}\${PFX}-*.bmp"
    !if "${PFX}" == "inst"
      File "${ART}\finish.wav"
    !endif
  FunctionEnd

  ; esconde o cabeçalho (página de janela inteira)
  Function ${UN}HeaderHide
    GetDlgItem $0 $HWNDPARENT 1034
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1037
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1038
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1039
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1046
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $HWNDPARENT 1035
    ShowWindow $0 ${SW_HIDE}
  FunctionEnd

  ; cria a página de janela inteira com a arte $0 (nome sem extensão) ao fundo
  Function ${UN}FullPage
    Pop $PageArt
    Call ${UN}HeaderHide
    nsDialogs::Create 1044
    Pop $Dlg
    SetCtlColors $Dlg ${C_BONE} ${C_BG}
    ${NSD_CreateBitmap} 0 0 100% 100% ""
    Pop $Bg
    ${NSD_SetStretchedImage} $Bg "$PLUGINSDIR\$PageArt$Scale2x.bmp" $BgImg
  FunctionEnd

  ; página de progresso: arte inteira, barra vermelha sem tema, texto de status no painel liso, sem lista de detalhes
  Function ${UN}ThemeInstFiles
    Exch $5                                   ; nome da arte
    Call ${UN}HeaderHide
    FindWindow $1 "#32770" "" $HWNDPARENT     ; diálogo interno da página
    GetDlgItem $2 $HWNDPARENT 1044            ; área de janela inteira (referência de tamanho)
    System::Call '*(i,i,i,i) p .r3'
    System::Call 'user32::GetWindowRect(p r2, p r3)'
    System::Call 'user32::MapWindowPoints(p 0, p $HWNDPARENT, p r3, i 2)'
    System::Call '*$3(i .r6, i .r7, i .r8, i .r9)'
    System::Free $3
    IntOp $8 $8 - $6                          ; largura
    IntOp $9 $9 - $7                          ; altura
    System::Call 'user32::SetWindowPos(p r1, p 0, i r6, i r7, i r8, i r9, i 0x14)'
    SetCtlColors $1 ${C_BONE} ${C_BG}
    ; fundo: STATIC com bitmap esticado, no fundo da ordem Z
    System::Call 'user32::CreateWindowEx(i 0, t "STATIC", p 0, i 0x5400000E, i 0, i 0, i r8, i r9, p r1, p 0, p 0, p 0) p .r4'
    System::Call 'user32::LoadImage(p 0, t "$PLUGINSDIR\$5$Scale2x.bmp", i 0, i r8, i r9, i 0x10) p .r0'
    SendMessage $4 0x172 0 $0                 ; STM_SETIMAGE
    System::Call 'user32::SetWindowPos(p r4, p 1, i 0, i 0, i 0, i 0, i 0x13)'   ; HWND_BOTTOM, sem mover
    ; posições relativas à arte (497×314): trilho 36..461 × 216..274
    IntOp $R0 $8 * 44
    IntOp $R0 $R0 / 497                       ; x
    IntOp $R1 $8 * 409
    IntOp $R1 $R1 / 497                       ; largura
    IntOp $R2 $9 * 228
    IntOp $R2 $R2 / 314                       ; y barra
    IntOp $R3 $9 * 14
    IntOp $R3 $R3 / 314                       ; altura barra
    IntOp $R4 $9 * 250
    IntOp $R4 $R4 / 314                       ; y texto
    IntOp $R5 $9 * 18
    IntOp $R5 $R5 / 314                       ; altura texto
    GetDlgItem $0 $1 1004                     ; barra de progresso
    System::Call 'uxtheme::SetWindowTheme(p r0, w " ", w " ")'
    SendMessage $0 0x409 0 0x001A1EB4         ; PBM_SETBARCOLOR  (BGR: vermelho-sangue B41E1A)
    SendMessage $0 0x2001 0 0x00060606        ; PBM_SETBKCOLOR
    System::Call 'user32::SetWindowPos(p r0, p 0, i R0, i R2, i R1, i R3, i 0x14)'
    GetDlgItem $0 $1 1006                     ; texto de status
    SetCtlColors $0 ${C_BONE} ${C_PANEL}
    CreateFont $3 "Georgia" 10 400 /ITALIC
    SendMessage $0 ${WM_SETFONT} $3 1
    System::Call 'user32::SetWindowPos(p r0, p 0, i R0, i R4, i R1, i R5, i 0x14)'
    GetDlgItem $0 $1 1027                     ; botão "Ver detalhes"
    ShowWindow $0 ${SW_HIDE}
    GetDlgItem $0 $1 1016                     ; lista de detalhes
    ShowWindow $0 ${SW_HIDE}
    Pop $5
  FunctionEnd

!macroend
!insertmacro THEME_FUNCS "" "inst"
!insertmacro THEME_FUNCS "un." "un"

; =====================================================================================================
;  Instalador
; =====================================================================================================
Function .onInit
  ; já instalado? reaproveita a pasta
  ReadRegStr $0 HKCU "${REGKEY}" "InstallDir"
  ${If} $0 != ""
    StrCpy $INSTDIR $0
  ${EndIf}
  StrCpy $RunNow ${BST_CHECKED}
FunctionEnd

Function WelcomeShow
  Push "inst-welcome"
  Call FullPage
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Function NotesShow
  Push "inst-notes"
  Call FullPage
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Function DirShow
  Push "inst-dir"
  Call FullPage
  ; campo da pasta + Procurar, dentro do painel liso desenhado na arte (22..300 × 172..236)
  ${NSD_CreateText} 7% 59.6% 39.4% 6% "$INSTDIR"
  Pop $DirEdit
  SetCtlColors $DirEdit ${C_BONE} 1A0A0A
  ; sem a borda 3D: a moldura do campo está desenhada na arte
  System::Call 'user32::GetWindowLong(p $DirEdit, i -20) i .r1'
  IntOp $1 $1 & 0xFFFFFDFF
  System::Call 'user32::SetWindowLong(p $DirEdit, i -20, i r1)'
  System::Call 'user32::GetWindowLong(p $DirEdit, i -16) i .r1'
  IntOp $1 $1 & 0xFF7FFFFF
  System::Call 'user32::SetWindowLong(p $DirEdit, i -16, i r1)'
  System::Call 'user32::SetWindowPos(p $DirEdit, p 0, i 0, i 0, i 0, i 0, i 0x37)'
  CreateFont $0 "Consolas" 10 400
  SendMessage $DirEdit ${WM_SETFONT} $0 1
  ${NSD_OnChange} $DirEdit DirChanged
  ${NSD_CreateButton} 47.6% 58.2% 11.4% 8.6% "Procurar…"
  Pop $0
  ${NSD_OnClick} $0 DirBrowse
  ${NSD_CreateLabel} 6.4% 68.8% 53.4% 5.6% ""
  Pop $DirSpace
  SetCtlColors $DirSpace ${C_DIM} ${C_PANEL}
  CreateFont $0 "Georgia" 9 400 /ITALIC
  SendMessage $DirSpace ${WM_SETFONT} $0 1
  Call DirChanged
  ; a camada de bitmap fica atrás dos controles
  System::Call 'user32::SetWindowPos(p $Bg, p 1, i 0, i 0, i 0, i 0, i 0x13)'
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Function DirBrowse
  ${NSD_GetText} $DirEdit $0
  nsDialogs::SelectFolderDialog "Onde você quer ficar preso?" "$0"
  Pop $0
  ${If} $0 != "error"
  ${AndIf} $0 != ""
    ; escolher uma pasta "mãe" cria a subpasta do jogo dentro dela
    ${GetFileName} $0 $1
    ${If} $1 != "NaoSeMexa"
      StrCpy $0 "$0\NaoSeMexa"
    ${EndIf}
    ${NSD_SetText} $DirEdit $0
  ${EndIf}
FunctionEnd

Function DirChanged
  ${NSD_GetText} $DirEdit $0
  StrCpy $1 $0 3                              ; "C:\"
  ${DriveSpace} $1 "/D=F /S=M" $2
  IntOp $3 ${SIZE_KB} / 1024
  ${If} $2 == ""
    ${NSD_SetText} $DirSpace "A mansão ocupa cerca de $3 MB."
  ${ElseIf} $2 > 10240
    IntOp $2 $2 / 1024
    ${NSD_SetText} $DirSpace "Ocupa ~$3 MB  ·  livre: $2 GB"
  ${Else}
    ${NSD_SetText} $DirSpace "Ocupa ~$3 MB  ·  livre: $2 MB"
  ${EndIf}
FunctionEnd

Function DirLeave
  ${NSD_GetText} $DirEdit $0
  ${If} $0 == ""
    MessageBox MB_ICONEXCLAMATION "Escolha uma pasta para a mansão."
    Abort
  ${EndIf}
  StrCpy $INSTDIR $0
  ; testa permissão de escrita (instalação sem administrador)
  ClearErrors
  CreateDirectory "$INSTDIR"
  FileOpen $1 "$INSTDIR\.nsm-teste" w
  ${If} ${Errors}
    MessageBox MB_ICONEXCLAMATION "Não dá para escrever em:$\n$INSTDIR$\n$\nEscolha outra pasta (por exemplo, dentro da sua pasta de usuário)."
    Abort
  ${EndIf}
  FileClose $1
  Delete "$INSTDIR\.nsm-teste"
FunctionEnd

Function InstFilesShow
  Push "inst-progress"
  Call ThemeInstFiles
FunctionEnd

Function FinishShow
  Push "inst-finish"
  Call FullPage
  ${NSD_CreateCheckbox} 48.6% 66.6% 45.6% 9% " Entrar na mansão agora"
  Pop $RunBox
  System::Call 'uxtheme::SetWindowTheme(p $RunBox, w " ", w " ")'
  SetCtlColors $RunBox ${C_BONE} ${C_PANEL}
  CreateFont $0 "Georgia" 10 700 /ITALIC
  SendMessage $RunBox ${WM_SETFONT} $0 1
  ${NSD_SetState} $RunBox $RunNow
  System::Call 'user32::SetWindowPos(p $Bg, p 1, i 0, i 0, i 0, i 0, i 0x13)'
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 ${SW_HIDE}                    ; sem "Voltar" no fim
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:Concluir"
  ; um susto curto (batidas de coração + rangido)
  System::Call 'winmm::PlaySoundW(w "$PLUGINSDIR\finish.wav", p 0, i 0x20001)'   ; SND_FILENAME|SND_ASYNC
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Function FinishLeave
  System::Call 'winmm::PlaySoundW(p 0, p 0, i 0)'
  ${NSD_GetState} $RunBox $RunNow
  ${If} $RunNow == ${BST_CHECKED}
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Section "Jogo" SecMain
  SectionIn RO
  SetDetailsPrint textonly
  DetailPrint "Acendendo as velas…"
  ; o jogo está aberto? (o .exe não pode ser substituído)
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    retry:
    ClearErrors
    Delete "$INSTDIR\${EXE}"
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "NÃO SE MEXA! está aberto. Feche o jogo e clique em Repetir." /SD IDCANCEL IDRETRY retry
      Abort "O jogo estava aberto."
    ${EndIf}
    ; atualização: limpa os arquivos da versão anterior (só os do jogo)
    RMDir /r "$INSTDIR\resources"
    RMDir /r "$INSTDIR\locales"
  ${EndIf}
  DetailPrint "Abrindo as portas da mansão…"
  !ifdef SLOWTEST
    Sleep 9000                                ; só nos testes de captura de tela
  !endif
  SetDetailsPrint none
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  SetDetailsPrint textonly
  DetailPrint "Escondendo as chaves…"
  WriteUninstaller "$INSTDIR\${UNEXE}"
  DetailPrint "Trancando a porta de saída…"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "Jogo de terror e sobrevivência"
  CreateShortcut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "Jogo de terror e sobrevivência"
  WriteRegStr HKCU "${REGKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "Version" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" '"$INSTDIR\${EXE}",0'
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\${UNEXE}"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\${UNEXE}" /S'
  WriteRegStr HKCU "${UNKEY}" "URLInfoAbout" "${SITE}"
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" ${SIZE_KB}
  DetailPrint "Ele acordou."
SectionEnd

; =====================================================================================================
;  Desinstalador
; =====================================================================================================
Function un.onInit
  StrCpy $WipeData ${BST_UNCHECKED}
  SetAutoClose true
FunctionEnd

Function un.ConfirmShow
  Push "un-confirm"
  Call un.FullPage
  ${NSD_CreateCheckbox} 43.2% 66.6% 51.8% 9% " Apagar também o progresso salvo"
  Pop $WipeBox
  System::Call 'uxtheme::SetWindowTheme(p $WipeBox, w " ", w " ")'
  SetCtlColors $WipeBox ${C_BONE} ${C_PANEL}
  CreateFont $0 "Georgia" 9 400 /ITALIC
  SendMessage $WipeBox ${WM_SETFONT} $0 1
  ${NSD_SetState} $WipeBox $WipeData
  System::Call 'user32::SetWindowPos(p $Bg, p 1, i 0, i 0, i 0, i 0, i 0x13)'
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:Desinstalar"
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Function un.ConfirmLeave
  ${NSD_GetState} $WipeBox $WipeData
FunctionEnd

Function un.InstFilesShow
  Push "un-progress"
  Call un.ThemeInstFiles
FunctionEnd

Function un.FinishShow
  Push "un-finish"
  Call un.FullPage
  GetDlgItem $0 $HWNDPARENT 3
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 2
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:Fechar"
  nsDialogs::Show
  ${NSD_FreeImage} $BgImg
FunctionEnd

Section "Uninstall"
  SetDetailsPrint textonly
  DetailPrint "Apagando as velas…"
  retry:
  ClearErrors
  Delete "$INSTDIR\${EXE}"
  ${If} ${Errors}
  ${AndIf} ${FileExists} "$INSTDIR\${EXE}"
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "NÃO SE MEXA! está aberto. Feche o jogo e clique em Repetir." /SD IDCANCEL IDRETRY retry
    Abort "O jogo estava aberto."
  ${EndIf}
  DetailPrint "Fechando as portas…"
  !ifdef SLOWTEST
    Sleep 9000                                ; só nos testes de captura de tela
  !endif
  SetDetailsPrint none
  ; apaga só o que o instalador colocou (nunca a pasta inteira às cegas)
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\LICENSE*"
  Delete "$INSTDIR\*.html"
  Delete "$INSTDIR\${UNEXE}"
  RMDir "$INSTDIR"
  SetDetailsPrint textonly
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "${REGKEY}"
  ${If} $WipeData == ${BST_CHECKED}
    DetailPrint "Apagando os rastros…"
    RMDir /r "${USERDATA}"
  ${EndIf}
  DetailPrint "Você escapou."
SectionEnd
