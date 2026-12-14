# Module-free contract tests. Mock all OS queries before invoking either exporter.
param([Parameter(Mandatory)][string]$Folder)
$ErrorActionPreference = 'Stop'
function Import-Module { param($Name) if ($Name -ne 'ActiveDirectory') { throw 'Unexpected module' } }
function Get-ADDefaultDomainPasswordPolicy {
    [pscustomobject]@{ MinPasswordLength=14; LockoutThreshold=5; PasswordHistoryCount=10; ReversibleEncryptionEnabled=$false }
}
function Get-ADUser {
    param($Filter,$Properties,$Identity)
    [pscustomobject]@{ Enabled=$true; LastLogonDate=$null; PasswordNeverExpires=$true }
}
function Get-ADDomain { [pscustomobject]@{ DomainSID=[pscustomobject]@{Value='S-1-5-21-123'} } }
function Get-ADGroupMember { param($Identity) [pscustomobject]@{ objectClass='user' } }
function Get-NetFirewallProfile { param($PolicyStore) 1..3 | ForEach-Object { [pscustomobject]@{Enabled='True'} } }
function Get-MpComputerStatus { [pscustomobject]@{RealTimeProtectionEnabled=$true} }
function Get-HotFix { throw 'Unavailable' }
function Get-LocalUser { [pscustomobject]@{SID=[pscustomobject]@{Value='S-1-5-21-501'};Enabled=$false} }
function Get-LocalGroupMember { param($SID) 'a','b' }
function Get-Service { param($Name) [pscustomobject]@{Status='Stopped'} }
function Get-SmbServerConfiguration { [pscustomobject]@{EnableSMB1Protocol=$false} }
function Get-ItemPropertyValue { param($Path,$Name) 1 }
function Get-BitLockerVolume { param($MountPoint) [pscustomobject]@{ProtectionStatus='On'} }
function Get-WinEvent { param($ListLog) [pscustomobject]@{MaximumSizeInBytes=128MB} }
foreach ($name in @('Directory','Windows')) {
    $exporter = Join-Path $PSScriptRoot "../collectors/Export-$name.ps1"
    $target = Join-Path $Folder "$name.json"
    & $exporter -Scope exercise -AssetId host -OutputPath $target -Authorized
    $failed = $false
    try { & $exporter -Scope exercise -AssetId host -OutputPath $target -Authorized }
    catch { $failed = $true }
    if (-not $failed) { throw 'Output overwrite permitted' }
}
