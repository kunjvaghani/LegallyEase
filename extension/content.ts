// Content script to highlight risky clauses on webpages

interface RedFlag {
    quote: string
    explanation: string
    severity: "high" | "medium"
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "highlight") {
        highlightRedFlags(message.redFlags)
        sendResponse({ success: true })
    }
    return true
})

function highlightRedFlags(redFlags: RedFlag[]) {
    // Remove existing highlights
    document.querySelectorAll(".legallyease-highlight").forEach((el) => {
        const parent = el.parentNode
        if (parent) {
            parent.replaceChild(document.createTextNode(el.textContent || ""), el)
            parent.normalize()
        }
    })

    // Highlight each red flag
    redFlags.forEach((flag) => {
        highlightText(flag.quote, flag.severity, flag.explanation)
    })
}

function highlightText(searchText: string, severity: "high" | "medium", explanation: string) {
    const bodyText = document.body.innerText
    const cleanSearch = searchText.trim()

    // Find approximate matches (first 50 characters)
    const searchStart = cleanSearch.substring(0, 50)

    if (!bodyText.includes(searchStart)) {
        console.log("Text not found on page:", searchStart)
        return
    }

    // Walk through all text nodes
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode: (node) => {
                // Skip script, style, and already highlighted elements
                const parent = node.parentElement
                if (!parent) return NodeFilter.FILTER_REJECT
                if (
                    parent.tagName === "SCRIPT" ||
                    parent.tagName === "STYLE" ||
                    parent.classList.contains("legallyease-highlight") ||
                    parent.closest(".legallyease-highlight")
                ) {
                    return NodeFilter.FILTER_REJECT
                }
                return NodeFilter.FILTER_ACCEPT
            },
        }
    )

    const nodesToHighlight: { node: Text; start: number; length: number }[] = []
    let currentNode: Node | null

    while ((currentNode = walker.nextNode())) {
        const textNode = currentNode as Text
        const text = textNode.textContent || ""

        // Look for the start of our search text
        const index = text.toLowerCase().indexOf(searchStart.toLowerCase())
        if (index !== -1) {
            nodesToHighlight.push({
                node: textNode,
                start: index,
                length: Math.min(searchStart.length, text.length - index),
            })
        }
    }

    // Apply highlights
    nodesToHighlight.forEach(({ node, start, length }) => {
        const text = node.textContent || ""
        const before = text.substring(0, start)
        const highlight = text.substring(start, start + length)
        const after = text.substring(start + length)

        const span = document.createElement("span")
        span.className = "legallyease-highlight"
        span.setAttribute("data-severity", severity)
        span.setAttribute("data-explanation", explanation)
        span.textContent = highlight

        // Apply styles
        if (severity === "high") {
            span.style.backgroundColor = "#fee2e2"
            span.style.borderBottom = "2px solid #ef4444"
        } else {
            span.style.backgroundColor = "#fef3c7"
            span.style.borderBottom = "2px solid #f59e0b"
        }
        span.style.cursor = "help"
        span.style.padding = "2px 0"
        span.style.borderRadius = "2px"
        span.style.transition = "all 0.2s"

        // Add hover effect
        span.addEventListener("mouseenter", () => {
            span.style.backgroundColor = severity === "high" ? "#fecaca" : "#fde68a"
            showTooltip(span, explanation)
        })

        span.addEventListener("mouseleave", () => {
            span.style.backgroundColor = severity === "high" ? "#fee2e2" : "#fef3c7"
            hideTooltip()
        })

        // Replace the text node
        const parent = node.parentNode
        if (parent) {
            const fragment = document.createDocumentFragment()
            if (before) fragment.appendChild(document.createTextNode(before))
            fragment.appendChild(span)
            if (after) fragment.appendChild(document.createTextNode(after))
            parent.replaceChild(fragment, node)
        }
    })
}

let currentTooltip: HTMLDivElement | null = null

function showTooltip(element: HTMLElement, text: string) {
    hideTooltip()

    const tooltip = document.createElement("div")
    tooltip.className = "legallyease-tooltip"
    tooltip.textContent = text
    tooltip.style.position = "absolute"
    tooltip.style.backgroundColor = "#1f2937"
    tooltip.style.color = "#fff"
    tooltip.style.padding = "12px 16px"
    tooltip.style.borderRadius = "8px"
    tooltip.style.fontSize = "13px"
    tooltip.style.lineHeight = "1.5"
    tooltip.style.maxWidth = "300px"
    tooltip.style.zIndex = "999999"
    tooltip.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.1)"
    tooltip.style.pointerEvents = "none"

    document.body.appendChild(tooltip)

    const rect = element.getBoundingClientRect()
    const tooltipRect = tooltip.getBoundingClientRect()

    let top = rect.bottom + window.scrollY + 8
    let left = rect.left + window.scrollX + rect.width / 2 - tooltipRect.width / 2

    // Adjust if tooltip goes off screen
    if (left < 10) left = 10
    if (left + tooltipRect.width > window.innerWidth - 10) {
        left = window.innerWidth - tooltipRect.width - 10
    }

    tooltip.style.top = `${top}px`
    tooltip.style.left = `${left}px`

    currentTooltip = tooltip
}

function hideTooltip() {
    if (currentTooltip) {
        currentTooltip.remove()
        currentTooltip = null
    }
}

export { }
