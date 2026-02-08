import { useState } from "react"
import axios from "axios"

interface RedFlag {
  quote: string
  explanation: string
  severity: "high" | "medium"
}

interface Analysis {
  score: number
  summary: string
  red_flags: RedFlag[]
}

function IndexPopup() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [expandedFlag, setExpandedFlag] = useState<number | null>(null)

  const scanDocument = async () => {
    setLoading(true)
    setError("")
    setAnalysis(null)

    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

      if (!tab.id) {
        throw new Error("No active tab found")
      }

      // Inject content script to extract text
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Extract visible text from the page
          const bodyText = document.body.innerText
            .replace(/\s+/g, " ")
            .trim()
          return bodyText
        },
      })

      const pageText = results[0]?.result

      if (!pageText || pageText.length < 50) {
        throw new Error("Not enough text found on this page. Please navigate to a page with legal content.")
      }

      // Call backend API
      const backendUrl = process.env.PLASMO_PUBLIC_BACKEND_URL || "http://localhost:3000"
      const response = await axios.post(`${backendUrl}/api/analyze-contract`, {
        text: pageText.substring(0, 10000), // Limit to first 10k chars
      })

      setAnalysis(response.data)

      // Send red flags to content script for highlighting
      await chrome.tabs.sendMessage(tab.id, {
        action: "highlight",
        redFlags: response.data.red_flags,
      })
    } catch (err) {
      console.error("Scan error:", err)
      setError(err instanceof Error ? err.message : "Failed to analyze document")
    } finally {
      setLoading(false)
    }
  }

  const getRiskColor = (score: number) => {
    if (score >= 70) return "#ef4444" // Red
    if (score >= 40) return "#f59e0b" // Orange
    return "#10b981" // Green
  }

  const getRiskLabel = (score: number) => {
    if (score >= 70) return "High Risk"
    if (score >= 40) return "Medium Risk"
    return "Low Risk"
  }

  return (
    <div
      style={{
        width: "380px",
        minHeight: "500px",
        backgroundColor: "#0f172a", // Navy Blue
        color: "#f1f5f9",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}>
      {/* Header */}
      <div
        style={{
          padding: "20px",
          borderBottom: "1px solid #1e293b",
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
        }}>
        <h1
          style={{
            margin: 0,
            fontSize: "24px",
            fontWeight: "700",
            color: "#10b981", // Emerald
          }}>
          LegallyEase
        </h1>
        <p
          style={{
            margin: "4px 0 0",
            fontSize: "12px",
            color: "#94a3b8",
          }}>
          Your Personal Legal Advocate
        </p>
      </div>

      {/* Content */}
      <div style={{ padding: "20px" }}>
        {!analysis && !loading && !error && (
          <div style={{ textAlign: "center", paddingTop: "40px" }}>
            <div
              style={{
                fontSize: "48px",
                marginBottom: "20px",
              }}>
              ⚖️
            </div>
            <p
              style={{
                fontSize: "14px",
                color: "#cbd5e1",
                marginBottom: "24px",
              }}>
              Scan legal documents for risky clauses and get plain English explanations.
            </p>
            <button
              onClick={scanDocument}
              style={{
                width: "100%",
                padding: "14px 24px",
                fontSize: "16px",
                fontWeight: "600",
                color: "#fff",
                backgroundColor: "#10b981",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#059669"
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#10b981"
              }}>
              🔍 Scan This Document
            </button>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: "center", paddingTop: "60px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                border: "4px solid #1e293b",
                borderTop: "4px solid #10b981",
                borderRadius: "50%",
                margin: "0 auto 20px",
                animation: "spin 1s linear infinite",
              }}
            />
            <p style={{ fontSize: "14px", color: "#cbd5e1" }}>
              Analyzing document...
            </p>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "16px",
              backgroundColor: "#7f1d1d",
              borderRadius: "8px",
              marginBottom: "16px",
            }}>
            <p style={{ margin: 0, fontSize: "14px", color: "#fca5a5" }}>
              ⚠️ {error}
            </p>
          </div>
        )}

        {analysis && (
          <>
            {/* Risk Score */}
            <div
              style={{
                textAlign: "center",
                marginBottom: "24px",
                padding: "20px",
                backgroundColor: "#1e293b",
                borderRadius: "12px",
              }}>
              <div
                style={{
                  fontSize: "48px",
                  fontWeight: "700",
                  color: getRiskColor(analysis.score),
                  marginBottom: "8px",
                }}>
                {analysis.score}/100
              </div>
              <div
                style={{
                  fontSize: "16px",
                  fontWeight: "600",
                  color: getRiskColor(analysis.score),
                }}>
                {getRiskLabel(analysis.score)}
              </div>
            </div>

            {/* Summary */}
            <div style={{ marginBottom: "20px" }}>
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#cbd5e1",
                  marginBottom: "8px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}>
                Quick Summary
              </h3>
              <p
                style={{
                  fontSize: "14px",
                  lineHeight: "1.6",
                  color: "#e2e8f0",
                  margin: 0,
                }}>
                {analysis.summary}
              </p>
            </div>

            {/* Red Flags */}
            {analysis.red_flags.length > 0 && (
              <div>
                <h3
                  style={{
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "#ef4444",
                    marginBottom: "12px",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}>
                  🚩 Red Flags ({analysis.red_flags.length})
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {analysis.red_flags.map((flag, index) => (
                    <div
                      key={index}
                      style={{
                        backgroundColor: "#1e293b",
                        borderRadius: "8px",
                        overflow: "hidden",
                        border: `1px solid ${flag.severity === "high" ? "#ef4444" : "#f59e0b"
                          }`,
                      }}>
                      <button
                        onClick={() =>
                          setExpandedFlag(expandedFlag === index ? null : index)
                        }
                        style={{
                          width: "100%",
                          padding: "12px",
                          backgroundColor: "transparent",
                          border: "none",
                          color: "#fff",
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: "500",
                            flex: 1,
                          }}>
                          {flag.quote.substring(0, 60)}
                          {flag.quote.length > 60 ? "..." : ""}
                        </span>
                        <span style={{ marginLeft: "8px" }}>
                          {expandedFlag === index ? "▼" : "▶"}
                        </span>
                      </button>
                      {expandedFlag === index && (
                        <div
                          style={{
                            padding: "12px",
                            borderTop: "1px solid #334155",
                            backgroundColor: "#0f172a",
                          }}>
                          <p
                            style={{
                              fontSize: "12px",
                              color: "#cbd5e1",
                              margin: "0 0 8px",
                              fontStyle: "italic",
                            }}>
                            "{flag.quote}"
                          </p>
                          <p
                            style={{
                              fontSize: "12px",
                              color: "#e2e8f0",
                              margin: 0,
                              lineHeight: "1.5",
                            }}>
                            {flag.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rescan Button */}
            <button
              onClick={scanDocument}
              style={{
                width: "100%",
                padding: "12px",
                marginTop: "20px",
                fontSize: "14px",
                fontWeight: "600",
                color: "#fff",
                backgroundColor: "#334155",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#475569"
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#334155"
              }}>
              🔄 Scan Again
            </button>
          </>
        )}
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  )
}

export default IndexPopup
