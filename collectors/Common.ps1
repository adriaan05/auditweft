Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Write-Observation {
    param([hashtable]$Asset)
    $snapshot = [ordered]@{
        schema_version = 1
        scope = $Scope
        captured_at = [DateTime]::UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        assets = @($Asset)
    }
    $json = ConvertTo-Json -InputObject $snapshot -Depth 6
    $path = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath)
    $stream = [IO.File]::Open($path, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
    try {
        $bytes = [Text.UTF8Encoding]::new($false).GetBytes($json)
        $stream.Write($bytes, 0, $bytes.Length)
    } finally { $stream.Dispose() }
}

function Read-Observation {
    param([string]$Name, [scriptblock]$Measure)
    try {
        $value = & $Measure
        if ($value -is [bool] -or $value -is [int]) { $Facts[$Name] = $value }
        else { Write-Warning "Unavailable measurement: $Name" }
    } catch { Write-Warning "Unavailable measurement: $Name" }
}
