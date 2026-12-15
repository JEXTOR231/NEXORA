[Console]::OutputEncoding = [Text.UTF8Encoding]::new()
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class Foreground {
    [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] public struct MonitorInfo { public int Size; public Rect Bounds, Work; public uint Flags; }
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect bounds);
    [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr window);
    [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr window, uint flags);
    [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr monitor, ref MonitorInfo info);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr window, StringBuilder name, int capacity);
    [DllImport("shell32.dll")] private static extern int SHQueryUserNotificationState(out int state);
    public static bool Covers(Rect window, Rect screen) {
        const int edgeTolerance = 3;
        return window.Left <= screen.Left + edgeTolerance && window.Top <= screen.Top + edgeTolerance
            && window.Right >= screen.Right - edgeTolerance && window.Bottom >= screen.Bottom - edgeTolerance;
    }
    public static bool IsPresentation() {
        int state;
        return SHQueryUserNotificationState(out state) == 0 && (state == 3 || state == 4);
    }
    public static bool ShouldHide(IntPtr window) {
        if (IsPresentation()) return true;
        if (window == IntPtr.Zero) return false;
        var name = new StringBuilder(128);
        GetClassName(window, name, name.Capacity);
        switch (name.ToString()) {
            case "Progman": case "WorkerW": case "Shell_TrayWnd": case "Shell_SecondaryTrayWnd": return false;
        }
        if (IsZoomed(window)) return true;
        Rect bounds;
        if (!GetWindowRect(window, out bounds)) return false;
        var info = new MonitorInfo { Size = Marshal.SizeOf(typeof(MonitorInfo)) };
        if (!GetMonitorInfo(MonitorFromWindow(window, 2), ref info)) return false;
        return Covers(bounds, info.Bounds) || Covers(bounds, info.Work);
    }
}
'@
$previous = [IntPtr]::Zero
$processPath = ''
$lastSent = ''
while ($true) {
    $window = [Foreground]::GetForegroundWindow()
    if ($window.ToInt64().ToString() -ne $env:NEXORA_DOCK_HWND) {
        if ($env:NEXORA_WATCH_APPS -eq '1' -and $window -ne $previous) {
            $processPath = ''
            [uint32]$processId = 0
            $null = [Foreground]::GetWindowThreadProcessId($window, [ref]$processId)
            try { $processPath = (Get-Process -Id $processId -ErrorAction Stop).Path } catch {}
        }
        $json = @{ full = [Foreground]::ShouldHide($window); path = $processPath } | ConvertTo-Json -Compress
        if ($lastSent -ne $json) {
            [Console]::WriteLine($json)
            $lastSent = $json
        }
        $previous = $window
    }
    Start-Sleep -Milliseconds 250
}
