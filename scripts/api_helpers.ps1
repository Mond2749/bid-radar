function Get-BidApi {
    param([string]$Path)

    $response = Invoke-WebRequest `
        -Uri "http://127.0.0.1:8000$Path" `
        -UseBasicParsing

    [System.Text.Encoding]::UTF8.GetString(
        $response.RawContentStream.ToArray()
    ) | ConvertFrom-Json
}