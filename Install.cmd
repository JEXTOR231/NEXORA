@echo off
setlocal
set "dest=%LOCALAPPDATA%\NEXORA"
if /I "%~dp0"=="%dest%\" exit /b 0
robocopy "%~dp0." "%dest%" /E /R:1 /W:1
if errorlevel 8 (pause & exit /b 1)
powershell.exe -NoProfile -Command "$w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Programs')) 'NEXORA.lnk')); $s.TargetPath=Join-Path $env:dest 'NEXORA.exe'; $s.WorkingDirectory=$env:dest; $s.Save()"
start "" "%dest%\NEXORA.exe"
