[Console]::OutputEncoding=[Text.UTF8Encoding]::new()
Add-Type -AssemblyName System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class Foreground {
 [StructLayout(LayoutKind.Sequential)] public struct Rect {public int L,T,R,B;}
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
}
'@
if(!$eco){$video = (Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join ', '}
$gpu=$null
$i=0
while($true){
 $h=[Foreground]::GetForegroundWindow()
 $b=[Windows.Forms.Screen]::FromHandle($h).Bounds
 $r=New-Object Foreground+Rect
 $null=[Foreground]::GetWindowRect($h,[ref]$r)
 [uint32]$procId=0
 $null=[Foreground]::GetWindowThreadProcessId($h,[ref]$procId)
 $p=Get-Process -Id $procId -ErrorAction SilentlyContinue
 $full=($p.Name -ne 'explorer' -and $r.L -le $b.Left -and $r.R -ge $b.Right -and $r.T -le $b.Top -and $r.B -ge $b.Bottom)
 if(!$eco -and ($i++ % 5) -eq 0){
  $engines=Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue | Where-Object Name -like '*engtype_3D'
  if($engines){$gpu=[Math]::Min(100.0,[double](($engines | Measure-Object UtilizationPercentage -Sum).Sum))}
 }
 @{gpu=$gpu;video=$video;full=$full;path=$p.Path}|ConvertTo-Json -Compress
 if($eco){Start-Sleep -Seconds 3}else{Start-Sleep -Milliseconds 950}
}
