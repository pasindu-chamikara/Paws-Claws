$hosts = @(
    'ac-0cgnpy0-shard-00-00.4wk6coy.mongodb.net',
    'ac-0cgnpy0-shard-00-01.4wk6coy.mongodb.net',
    'ac-0cgnpy0-shard-00-02.4wk6coy.mongodb.net'
)

foreach ($host in $hosts) {
    Write-Output "HOST: $host"
    try {
        $records = Resolve-DnsName $host -ErrorAction Stop
        $records | Format-Table -AutoSize
    } catch {
        Write-Output "RESOLVE FAILED: $($_.Exception.Message)"
    }
    Write-Output '---'
}

Write-Output 'Testing port 27017 on each resolved host:'
foreach ($host in $hosts) {
    Write-Output "TESTING: $host"
    try {
        $result = Test-NetConnection -ComputerName $host -Port 27017 -WarningAction SilentlyContinue
        $result | Select-Object ComputerName, RemoteAddress, TcpTestSucceeded, PingSucceeded, PingReplyDetails | Format-Table -AutoSize
    } catch {
        Write-Output "TEST FAILED: $($_.Exception.Message)"
    }
    Write-Output '---'
}
