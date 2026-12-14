<# Read-only, current domain only. Export aggregates, never user names. #>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9_.-]{0,62}$')][string]$Scope,
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9_.-]{0,62}$')][string]$AssetId,
    [Parameter(Mandatory)][string]$OutputPath,
    [switch]$Authorized
)
if (-not $Authorized) { throw 'Confirm authorization using -Authorized before collection.' }
. "$PSScriptRoot/Common.ps1"
Import-Module ActiveDirectory
$Facts = @{}
$policy = Get-ADDefaultDomainPasswordPolicy
foreach ($pair in @{
    min_length = 'MinPasswordLength'
    lockout_threshold = 'LockoutThreshold'
    history_count = 'PasswordHistoryCount'
    reversible_storage = 'ReversibleEncryptionEnabled'
}.GetEnumerator()) {
    $value = $policy.($pair.Value)
    if ($null -ne $value) { $Facts[$pair.Key] = $value }
}

try {
    $cutoff = [DateTime]::UtcNow.AddDays(-90)
    $inactive = $missing = $exceptions = 0
    Get-ADUser -Filter 'Enabled -eq $true' -Properties LastLogonDate,PasswordNeverExpires |
        ForEach-Object {
            if ($null -eq $_.PasswordNeverExpires) { throw 'Incomplete account data' }
            if ($_.PasswordNeverExpires) { $exceptions++ }
            if ($null -eq $_.LastLogonDate) { $missing++ }
            elseif ($_.LastLogonDate.ToUniversalTime() -lt $cutoff) { $inactive++ }
        }
    $Facts.inactive_90d = $inactive
    $Facts.no_timestamp = $missing
    $Facts.never_expires = $exceptions
} catch { Write-Warning 'Account aggregates unavailable.' }

try {
    $group = (Get-ADDomain).DomainSID.Value + '-512'
    $members = @(Get-ADGroupMember -Identity $group)
    $Facts.admin_members = $members.Count
    $count = 0
    foreach ($member in $members) {
        if ($member.objectClass -eq 'user') {
            $entry = Get-ADUser -Identity $member -Properties PasswordNeverExpires
            if ($null -eq $entry.Enabled -or $null -eq $entry.PasswordNeverExpires) {
                throw 'Incomplete membership data'
            }
            if ($entry.Enabled -and $entry.PasswordNeverExpires) { $count++ }
        }
    }
    $Facts.admin_never_expires = $count
} catch { Write-Warning 'Administrative aggregates incomplete.' }

Write-Observation -Asset @{
    id = $AssetId
    platform = 'ad'
    kind = 'directory'
    os = 'Active Directory'
    facts = $Facts
}
