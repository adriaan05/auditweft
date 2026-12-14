<# Read-only on the local Windows installation. Unavailable measurements are omitted. #>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9_.-]{0,62}$')][string]$Scope,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9_.-]{0,62}$')][string]$AssetId,
    [Parameter(Mandatory)][string]$OutputPath,
    [ValidateSet('server','workstation')][string]$Kind='workstation',
    [switch]$Authorized
)
if (-not $Authorized) { throw 'Confirm authorization using -Authorized before collection.' }
. "$PSScriptRoot/Common.ps1"
$Facts = @{}
Read-Observation firewall_all {
    $profiles = @(Get-NetFirewallProfile -PolicyStore ActiveStore)
    if ($profiles.Count -eq 3 -and @($profiles | Where-Object { $_.Enabled -notin @('True','False') }).Count -eq 0) {
        @($profiles | Where-Object { $_.Enabled -eq 'True' }).Count -eq 3
    }
}
Read-Observation defender_realtime { (Get-MpComputerStatus).RealTimeProtectionEnabled }
Read-Observation hotfix_age_days {
    $recent = Get-HotFix | Where-Object { $_.InstalledOn -is [DateTime] } |
        Sort-Object InstalledOn -Descending | Select-Object -First 1
    if ($null -ne $recent -and $recent.InstalledOn -le (Get-Date)) {
        ((Get-Date) - $recent.InstalledOn).Days
    }
}
Read-Observation guest_enabled {
    (Get-LocalUser | Where-Object { $_.SID.Value.EndsWith('-501') }).Enabled
}
Read-Observation local_admins { @(Get-LocalGroupMember -SID 'S-1-5-32-544').Count }
Read-Observation remote_registry { (Get-Service -Name RemoteRegistry).Status -eq 'Running' }
Read-Observation smb1_server { (Get-SmbServerConfiguration).EnableSMB1Protocol }

$terminal = 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server'
Read-Observation rdp_enabled {
    $v = Get-ItemPropertyValue -Path $terminal -Name fDenyTSConnections
    if ($v -in @(0,1)) { $v -eq 0 }
}
if ($Facts['rdp_enabled'] -eq $true) {
    Read-Observation rdp_nla {
        $v = Get-ItemPropertyValue -Path "$terminal\WinStations\RDP-Tcp" -Name UserAuthentication
        if ($v -in @(0,1)) { $v -eq 1 }
    }
}
Read-Observation uac {
    $v = Get-ItemPropertyValue -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System' -Name EnableLUA
    if ($v -in @(0,1)) { $v -eq 1 }
}
Read-Observation bitlocker {
    $v = (Get-BitLockerVolume -MountPoint $env:SystemDrive).ProtectionStatus
    if ([string]$v -in @('On','Off')) { [string]$v -eq 'On' }
}
Read-Observation event_log_mib {
    $size = (Get-WinEvent -ListLog Security).MaximumSizeInBytes
    if ($size -gt 0) { [int][Math]::Floor($size / 1MB) }
}
Write-Observation -Asset @{
    id = $AssetId
    kind = $Kind.ToLowerInvariant()
    platform = 'windows'
    os = 'Windows'
    facts = $Facts
}
