Unicode True
RequestExecutionLevel user
SilentInstall silent
Name "NEXORA Setup"
OutFile "NEXORA-Setup-0.4.0-x64.exe"
SetCompressor zlib
SetCompress auto
!ifndef PAYLOAD
!define PAYLOAD "payload"
!endif
Section
 InitPluginsDir
 SetOutPath "$PLUGINSDIR\payload"
 File /r "${PAYLOAD}\*.*"
 ExecWait '"$PLUGINSDIR\payload\NEXORA.exe" --nexora-setup'
 IfErrors 0 +2
 MessageBox MB_ICONSTOP "Unable to start NEXORA Setup."
SectionEnd
