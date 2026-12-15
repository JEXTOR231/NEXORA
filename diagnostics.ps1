$ErrorActionPreference = 'SilentlyContinue'
$windows = Get-CimInstance Win32_OperatingSystem
$graphics = @(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name)
$processors = @(Get-CimInstance Win32_Processor | Select-Object -ExpandProperty Name -Unique)
$ram = @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 | ForEach-Object {
    @{ name = $_.ProcessName; mb = [math]::Round($_.WorkingSet64 / 1MB) }
})
$before = @{}
Get-Process | ForEach-Object { if ($null -ne $_.CPU) { $before[$_.Id] = $_.CPU } }
$clock = [Diagnostics.Stopwatch]::StartNew()
Start-Sleep -Milliseconds 750
$cpu = @(Get-Process | ForEach-Object {
    if ($before.ContainsKey($_.Id) -and $null -ne $_.CPU) {
        $percent = 100 * ($_.CPU - $before[$_.Id]) / $clock.Elapsed.TotalSeconds / [Environment]::ProcessorCount
        if ($percent -gt 0) { @{name = $_.ProcessName; percent = [math]::Min(100, [math]::Round($percent, 1))} }
    }
} | Sort-Object { $_.percent } -Descending | Select-Object -First 5)
$disks = @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Where-Object Size | ForEach-Object {
    @{ drive = $_.DeviceID; freeGB = [math]::Round($_.FreeSpace / 1GB, 1); sizeGB = [math]::Round($_.Size / 1GB, 1) }
})
$powerResult = & (Join-Path ([Environment]::SystemDirectory) 'powercfg.exe') /getactivescheme
$powerName = if ("$powerResult" -match '\((.*)\)\s*$') { $Matches[1] }
@{
    windows = if ($windows) { "$($windows.Caption) ($($windows.BuildNumber))" }
    cpuModels = $processors; gpuModels = $graphics
    systemDrive = $env:SystemDrive; disks = $disks; power = $powerName
    topRAM = $ram; topCPU = $cpu
    uptimeHours = if ($windows.LastBootUpTime) { [math]::Round(((Get-Date) - $windows.LastBootUpTime).TotalHours, 1) }
} | ConvertTo-Json -Depth 4 -Compress
