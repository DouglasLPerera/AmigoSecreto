@echo off
chcp 65001 >nul
net session >nul 2>nul || (powershell -NoProfile -Command "Start-Process -Verb RunAs -FilePath '%~f0'" & exit /b)
rem Permite que aparelhos da mesma rede local abram o jogo (somente a porta 8123).
netsh advfirewall firewall delete rule name="Amigo Secreto" >nul
netsh advfirewall firewall add rule name="Amigo Secreto" dir=in action=allow protocol=TCP localport=8123 remoteip=localsubnet profile=any
echo.
echo Pronto. Os celulares do mesmo Wi-Fi ja podem abrir o jogo.
echo Para desfazer depois, apague a regra "Amigo Secreto" no Firewall do Windows.
pause
