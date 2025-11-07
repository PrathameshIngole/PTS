try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/register" -Method Post -ContentType "application/json" -Body '{"name":"Test User","email":"test@example.com","password":"password123","role":"coordinator"}'
    Write-Output "Response received:"
    $response | ConvertTo-Json -Depth 10
} catch {
    Write-Error "Error calling API: $_"
    if ($_.Exception.Response) {
        $statusCode = [int]$_.Exception.Response.StatusCode
        $statusDescription = $_.Exception.Response.StatusDescription
        Write-Output "Status Code: $statusCode"
        Write-Output "Status Description: $statusDescription"
        
        if ($_.ErrorDetails.Message) {
            Write-Output "Error Details: $($_.ErrorDetails.Message)"
        }
    }
} 