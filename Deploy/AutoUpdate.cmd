@echo off
setlocal EnableExtensions EnableDelayedExpansion

cd /d "%~dp0"

set "REPO=https://github.com/microdoc-lab/microdoc"
set "ROOT=%~dp0.."
set "ZIP=%~dp0microdoc.zip"
set "STATUS=%~dp0http-status.txt"
set "DIR=%ROOT:\=\\%"

echo.
echo ========================================
echo  MicroDoc deployment
echo ========================================
echo.

rem ------------------------------------------------
rem 1. Resolve latest release tag
rem ------------------------------------------------

echo Resolving latest GitHub release...

curl.exe -sS -L -o NUL -w "%%{url_effective}" "%REPO%/releases/latest" > "%STATUS%"

if errorlevel 1 (
    echo ERROR: Cannot resolve latest release.
    goto :ERROR
)

set /p LATEST_URL=<"%STATUS%"
set "TAG=!LATEST_URL:*/tag/=!"

if "!TAG!"=="!LATEST_URL!" (
    echo ERROR: Cannot extract release tag from:
    echo !LATEST_URL!
    goto :ERROR
)

set "ZIP=%~dp0microdoc-!TAG!.zip"
echo Latest release: !TAG!

rem ------------------------------------------------
rem 2. Download release archive
rem ------------------------------------------------

echo.
echo Downloading microdoc-!TAG!.zip...

set "URL=%REPO%/releases/download/!TAG!/microdoc-!TAG!.zip"

curl.exe -sS -L -o "%ZIP%" -w "%%{http_code}" "!URL!" > "%STATUS%"
set /p HTTP=<"%STATUS%"

if "!HTTP!"=="404" (
    echo Asset not found. Trying microdoc.zip...

    set "URL=%REPO%/releases/download/!TAG!/microdoc.zip"

    curl.exe -sS -L -o "%ZIP%" -w "%%{http_code}" "!URL!" > "%STATUS%"
    set /p HTTP=<"%STATUS%"
)

if not "!HTTP!"=="200" (
    echo ERROR: Download failed. HTTP status: !HTTP!
    goto :ERROR
)

echo Download completed.

rem ------------------------------------------------
rem 3. Stop service or application process
rem ------------------------------------------------

echo.
echo Stopping MicroDoc...

sc query "MicroDoc" >nul 2>&1

if not errorlevel 1 (
    set "SERVICE=1"

	echo Stopping service
    sc stop "MicroDoc" >nul 2>&1

    for /L %%i in (1,1,30) do (
        set "STATE="

        for /f "tokens=3" %%s in ('sc query "MicroDoc" ^| findstr /R /C:"STATE"') do (
            set "STATE=%%s"
        )

        if "!STATE!"=="1" goto :SERVICE_STOPPED

        timeout /t 1 /nobreak >nul
    )

    echo ERROR: MicroDoc service did not stop.
    goto :ERROR
) else (
    set "SERVICE=0"
	echo Terminating process
    taskkill /IM MicroDoc.exe /F >nul 2>&1
)

:SERVICE_STOPPED

echo MicroDoc stopped.

rem ------------------------------------------------
rem 4. Extract archive
rem ------------------------------------------------

echo.
echo Extracting files into:
echo %ROOT%

tar.exe -xf "%ZIP%" -C "%ROOT%"

if errorlevel 1 (
    echo ERROR: Extraction failed.
    goto :ERROR
)

del "%ZIP%" >nul 2>&1
del "%STATUS%" >nul 2>&1

rem ------------------------------------------------
rem 5. Register MicroDocCompare
rem ------------------------------------------------

echo.
echo Registering MicroDocCompare

call "%~dp0MicroDocCompareRegister.cmd"
if errorlevel 1 (
	echo ERROR: Cannot register MicroDocCompare service.
	goto :ERROR
)

rem ------------------------------------------------
rem 6. Start service or application
rem ------------------------------------------------

echo.
echo Starting MicroDoc...

if "!SERVICE!"=="1" (
    echo Starting service
	sc start "MicroDoc"

    if errorlevel 1 (
        echo ERROR: Cannot start MicroDoc service.
        goto :ERROR
    )
) else (
	echo Running application
    call "%~dp0ServerStart.cmd"

    if errorlevel 1 (
        echo ERROR: ServerStart.cmd failed.
        goto :ERROR
    )
)

echo.
echo ========================================
echo  MicroDoc deployment completed!
echo ========================================
echo.
pause
exit /b 0

:ERROR

echo.
echo ========================================
echo  DEPLOYMENT FAILED
echo ========================================
echo.

del "%STATUS%" >nul 2>&1

exit /b 1
```