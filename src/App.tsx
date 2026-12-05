import { useEffect, useRef, useState } from 'react'
import './App.css'

function createHighlightColor() {
  return `hsl(${Math.floor(Math.random() * 360)} 75% 84%)`
}

function App() {
  const [text, setText] = useState('')
  const [octets, setOctets] = useState(['', '', '', ''])
  const [maskBits, setMaskBits] = useState('')
  const [animatedMaskBits, setAnimatedMaskBits] = useState('')
  const [paddingColor, setPaddingColor] = useState('')
  const [paddedZeroCount, setPaddedZeroCount] = useState(0)
  const [andResult, setAndResult] = useState('')
  const [activeAndIndex, setActiveAndIndex] = useState(-1)
  const [delimiterCount, setDelimiterCount] = useState(0)
  const [decimalOctets, setDecimalOctets] = useState<string[]>([])
  const [decimalMaskOctets, setDecimalMaskOctets] = useState<string[]>([])
  const [revealedLabelLength, setRevealedLabelLength] = useState(0)
  const [segmentColors, setSegmentColors] = useState<string[]>([])
  const [visualizedText, setVisualizedText] = useState('')
  const [binarySegments, setBinarySegments] = useState<string[]>([])
  const [mergedSegmentCount, setMergedSegmentCount] = useState(0)
  const [stage, setStage] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const timers = useRef<number[]>([])
  const pendingDelayRef = useRef<(() => void) | null>(null)
  const pendingDelayTimerRef = useRef<number | null>(null)
  const skipRemainingDelaysRef = useRef(false)
  const [canSpeedUp, setCanSpeedUp] = useState(false)

  const stages = [
    'Enter Some Text',
    'Converting to Binary',
    'Removing Spaces',
    'Converting CIDR to Mask Bits',
    'Padding Mask to 32 Bits',
    'ANDing bits',
    'Returning Octet Delimiters',
    'Converting Octets to Decimal',
  ]
  const networkAddressLabel = ' is the network address'
  const subnetMaskLabel = ' is the subnet mask'

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  useEffect(() => {
    if (!isAnimating) {
      setCanSpeedUp(false)
      return
    }

    const timer = window.setTimeout(() => setCanSpeedUp(true), 2000)
    return () => window.clearTimeout(timer)
  }, [isAnimating])

  function delay(duration = 500) {
    if (skipRemainingDelaysRef.current) return Promise.resolve()

    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        pendingDelayRef.current = null
        pendingDelayTimerRef.current = null
        resolve()
      }, duration)
      timers.current.push(timer)
      pendingDelayRef.current = resolve
      pendingDelayTimerRef.current = timer
    })
  }

  function handleTextChange(value: string) {
    if (isAnimating) return
    setText(value)
    setVisualizedText('')
    const previousSegments = Array.from(text.matchAll(/\d+/g), (match) => match[0])
    const nextSegments = Array.from(value.matchAll(/\d+/g), (match) => match[0])
    let unchangedSegmentPrefix = 0
    while (
      unchangedSegmentPrefix < previousSegments.length &&
      unchangedSegmentPrefix < nextSegments.length &&
      previousSegments[unchangedSegmentPrefix] === nextSegments[unchangedSegmentPrefix]
    ) {
      unchangedSegmentPrefix += 1
    }

    let unchangedSegmentSuffix = 0
    while (
      unchangedSegmentSuffix < previousSegments.length - unchangedSegmentPrefix &&
      unchangedSegmentSuffix < nextSegments.length - unchangedSegmentPrefix &&
      previousSegments[previousSegments.length - unchangedSegmentSuffix - 1] ===
        nextSegments[nextSegments.length - unchangedSegmentSuffix - 1]
    ) {
      unchangedSegmentSuffix += 1
    }

    const changedSegmentCount =
      nextSegments.length - unchangedSegmentPrefix - unchangedSegmentSuffix
    setSegmentColors([
      ...segmentColors.slice(0, unchangedSegmentPrefix),
      ...Array.from({ length: changedSegmentCount }, createHighlightColor),
      ...segmentColors.slice(previousSegments.length - unchangedSegmentSuffix),
    ])
    setBinarySegments([])
    setMergedSegmentCount(0)
    setPaddingColor('')
    setPaddedZeroCount(0)
    setAndResult('')
    setActiveAndIndex(-1)
    setDelimiterCount(0)
    setDecimalOctets([])
    setDecimalMaskOctets([])
    setRevealedLabelLength(0)
    setStage(0)
  }

  function handleOctetChange(index: number, value: string) {
    if (isAnimating) return

    const digitsOnly = value.replace(/\D/g, '').slice(0, 3)
    const octetValue =
      digitsOnly === '' ? '' : String(Math.min(Number(digitsOnly), 255))
    const nextOctets = [...octets]
    nextOctets[index] = octetValue
    setOctets(nextOctets)
    handleTextChange(
      `${nextOctets.join('.')}${maskBits !== '' ? `/${maskBits}` : ''}`,
    )
  }

  function handleMaskBitsChange(value: string) {
    if (isAnimating) return

    const digitsOnly = value.replace(/\D/g, '').slice(0, 2)
    const nextMaskBits =
      digitsOnly === '' ? '' : String(Math.min(Number(digitsOnly), 32))
    setMaskBits(nextMaskBits)
    setAnimatedMaskBits(nextMaskBits)
    handleTextChange(
      `${octets.join('.')}${nextMaskBits !== '' ? `/${nextMaskBits}` : ''}`,
    )
  }

  async function keepGoing() {
    if (isAnimating) return
    skipRemainingDelaysRef.current = false
    setCanSpeedUp(false)
    setIsAnimating(true)

    if (stage === 0) {
      setStage(1)
      const characters = octets.map((octet) =>
        Number(octet).toString(2).padStart(8, '0'),
      )
      const binaryGroups: string[] = []
      setBinarySegments(octets)

      for (let index = 0; index < characters.length; index += 1) {
        await delay()
        binaryGroups.push(characters[index])
        setBinarySegments([...binaryGroups, ...octets.slice(index + 1)])
        const remainingText = octets.slice(index + 1).join('.')
        setVisualizedText(
          `${binaryGroups.join('.')}${remainingText ? `.${remainingText}` : ''}`,
        )
      }
    }

    else if (stage === 1) {
      setStage(2)
      setMergedSegmentCount(0)
      let animatedText = visualizedText
      const periodCount = visualizedText.split('.').length - 1
      for (let index = 0; index < periodCount; index += 1) {
        await delay()
        animatedText = animatedText.replace('.', '')
        setMergedSegmentCount(index + 1)
        setVisualizedText(animatedText)
      }
    }
    else if (stage === 2) {
      const bitCount = Number(maskBits)
      const animationDuration = 1000
      const animationStart = performance.now()
      setAnimatedMaskBits(maskBits)
      setStage(3)
      await new Promise<void>((resolve) => window.setTimeout(resolve, 40))

      while (true) {
        const elapsed = Math.min(performance.now() - animationStart, animationDuration)
        const settledBitCount = Math.floor((elapsed / animationDuration) * bitCount)
        const currentBits = Array.from({ length: bitCount }, (_, index) =>
          index < settledBitCount ? '1' : Math.random() < 0.5 ? '0' : '1',
        ).join('')
        setAnimatedMaskBits(currentBits)

        if (elapsed >= animationDuration) break
        await new Promise<void>((resolve) => window.setTimeout(resolve, 40))
      }

      setAnimatedMaskBits('1'.repeat(bitCount))
    }
    else if (stage === 3) {
      const bitCount = Number(maskBits)
      const zeroCount = 32 - bitCount
      const animationDuration = 1000
      const animationStart = performance.now()
      setPaddingColor(createHighlightColor())
      setPaddedZeroCount(0)
      setStage(4)

      while (zeroCount > 0) {
        const elapsed = Math.min(performance.now() - animationStart, animationDuration)
        setPaddedZeroCount(Math.floor((elapsed / animationDuration) * zeroCount))

        if (elapsed >= animationDuration) break
        await new Promise<void>((resolve) => window.setTimeout(resolve, 40))
      }

      setPaddedZeroCount(zeroCount)
    }
    else if (stage === 4) {
      const ipBits = binarySegments.join('')
      const mask = `${'1'.repeat(Number(maskBits))}${'0'.repeat(32 - Number(maskBits))}`
      const resultBits = Array.from(ipBits)
      setAndResult(ipBits)
      setStage(5)

      for (let index = 0; index < mask.length; index += 1) {
        setActiveAndIndex(index)
        await delay(160)
        resultBits[index] =
          resultBits[index] === '1' && mask[index] === '1' ? '1' : '0'
        setAndResult(resultBits.join(''))
      }

      setActiveAndIndex(-1)
    }
    else if (stage === 5) {
      setStage(6)
      setDelimiterCount(0)
      for (let index = 0; index < 3; index += 1) {
        await delay()
        setDelimiterCount(index + 1)
      }
    }
    else if (stage === 6) {
      setStage(7)
      const convertedOctets: string[] = []
      const convertedMaskOctets: string[] = []
      const mask = `${'1'.repeat(Number(maskBits))}${'0'.repeat(32 - Number(maskBits))}`

      for (let index = 0; index < 4; index += 1) {
        await delay()
        const octetBits = andResult.slice(index * 8, index * 8 + 8)
        convertedOctets.push(Number.parseInt(octetBits, 2).toString(10))
        const maskOctetBits = mask.slice(index * 8, index * 8 + 8)
        convertedMaskOctets.push(
          Number.parseInt(maskOctetBits, 2).toString(10),
        )
        setDecimalOctets([...convertedOctets])
        setDecimalMaskOctets([...convertedMaskOctets])
      }

      await delay(1000)
      const labelLength = Math.max(
        networkAddressLabel.length,
        subnetMaskLabel.length,
      )
      for (let index = 1; index <= labelLength; index += 1) {
        await delay(40)
        setRevealedLabelLength(index)
      }
    }

    setIsAnimating(false)
  }

  function speedUp() {
    skipRemainingDelaysRef.current = true
    if (pendingDelayRef.current) {
      if (pendingDelayTimerRef.current !== null) {
        window.clearTimeout(pendingDelayTimerRef.current)
        pendingDelayTimerRef.current = null
      }
      pendingDelayRef.current()
      pendingDelayRef.current = null
    }
  }

  const isMaskComplete = octets.every(
    (octet) => octet !== '' && Number(octet) <= 255,
  ) && maskBits !== '' && Number(maskBits) <= 32
  const maskBitsDisplay = stage >= 3 ? animatedMaskBits : maskBits

  return (
    <>
      <main className="text-entry">
        <h1>VizMask</h1>
        <h2>A Simple Network Subnet Mask Visualizer</h2>
        <label htmlFor="octet-1">Enter an IP Address:</label>
        <div className="octet-inputs">
          {octets.map((octet, index) => (
            <div className="octet-input" key={index}>
              <input
                id={`octet-${index + 1}`}
                name={`octet-${index + 1}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                aria-label={`Octet ${index + 1}`}
                value={octet}
                disabled={isAnimating}
                onChange={(event) => handleOctetChange(index, event.target.value)}
              />
              {index < 3 && <span aria-hidden="true">.</span>}
            </div>
          ))}
        </div>
        <div className="prefix-input-region">
          <label htmlFor="mask-bits">Enter the prefix length:</label>
          <div className="mask-bits-input">
            <span aria-hidden="true">/</span>
            <input
              id="mask-bits"
              name="mask-bits"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              aria-label="Number of mask bits"
              value={maskBits}
              disabled={isAnimating}
              onChange={(event) => handleMaskBitsChange(event.target.value)}
            />
          </div>
        </div>
        {stage > 0 && <h3 className="conversion-stage">{stages[stage]}</h3>}
        <div className="conversion-display" aria-live="polite">
          <output className="conversion-result">
            {stage === 0
              ? (() => {
                  let segmentIndex = 0
                  return text.split('/')[0].split(/([.])/).map((part, index) => {
                    if (!part) return null
                    if (part === '.') {
                      return <span key={index}>{part}</span>
                    }

                    const currentSegmentIndex = segmentIndex
                    segmentIndex += 1
                    return (
                      <span
                        className="character-highlight"
                        key={index}
                        style={{ backgroundColor: segmentColors[currentSegmentIndex] }}
                      >
                        {part}
                      </span>
                    )
                  })
                })()
              : stage === 7
                ? (
                    <>
                      {Array.from({ length: 4 }, (_, index) => (
                        <span key={index}>
                          <span
                            className="character-highlight"
                            style={{ backgroundColor: segmentColors[0] }}
                          >
                            {decimalOctets[index] ?? andResult.slice(index * 8, index * 8 + 8)}
                          </span>
                          {index < 3 && <span aria-hidden="true">.</span>}
                        </span>
                      ))}
                      {revealedLabelLength > 0 && (
                        <span>{networkAddressLabel.slice(0, revealedLabelLength)}</span>
                      )}
                    </>
                  )
                : stage === 5
                ? Array.from(andResult, (bit, index) => (
                    <span
                      className="character-highlight and-result-bit"
                      key={index}
                      style={{ backgroundColor: segmentColors[0] }}
                    >
                      {bit}
                    </span>
                  ))
                : stage === 6
                  ? Array.from(andResult, (bit, index) => (
                      <span key={index}>
                        <span
                          className="character-highlight and-result-bit"
                          style={{ backgroundColor: segmentColors[0] }}
                        >
                          {bit}
                        </span>
                        {(index + 1) % 8 === 0 &&
                          index < 31 &&
                          (index + 1) / 8 <= delimiterCount && (
                            <span aria-hidden="true">.</span>
                          )}
                      </span>
                    ))
                : stage === 1
                ? binarySegments.map((segment, index) => (
                    <span key={index}>
                      <span
                        className="character-highlight"
                        style={{ backgroundColor: segmentColors[index] }}
                      >
                        {segment}
                      </span>
                      {index < binarySegments.length - 1 && <span aria-hidden="true">.</span>}
                    </span>
                  ))
                : stage >= 2
                    ? binarySegments.map((segment, index) => (
                        <span key={index}>
                          <span
                            className="character-highlight"
                            style={{
                              backgroundColor: segmentColors[index <= mergedSegmentCount ? 0 : index],
                            }}
                          >
                            {segment}
                          </span>
                          {index < binarySegments.length - 1 &&
                            index >= mergedSegmentCount && (
                              <span aria-hidden="true">.</span>
                            )}
                        </span>
                      ))
                      : visualizedText}
          </output>
        </div>
        <div className="conversion-display">
          <output className="conversion-result" aria-live="polite">
            {stage === 7 ? (
              <>
                {Array.from({ length: 4 }, (_, index) => {
                  const maskOctetBits = `${'1'.repeat(Number(maskBits))}${'0'.repeat(32 - Number(maskBits))}`.slice(
                    index * 8,
                    index * 8 + 8,
                  )
                  const maskOctetValue = Number.parseInt(maskOctetBits, 2)
                  return (
                    <span key={index}>
                      <span
                        className="character-highlight"
                        style={{
                          backgroundColor:
                            maskOctetValue === 0 ? paddingColor : segmentColors[4],
                        }}
                      >
                        {decimalMaskOctets[index] ?? maskOctetBits}
                      </span>
                      {index < 3 && <span aria-hidden="true">.</span>}
                    </span>
                  )
                })}
                {revealedLabelLength > 0 && (
                  <span>{subnetMaskLabel.slice(0, revealedLabelLength)}</span>
                )}
              </>
            ) : stage >= 5 ? (
              Array.from(
                `${'1'.repeat(Number(maskBits))}${'0'.repeat(32 - Number(maskBits))}`,
                (bit, index) => {
                  const backgroundColor =
                    bit === '1' ? segmentColors[4] : paddingColor
                  return (
                    <span key={index}>
                      <span
                        className="character-highlight and-bit"
                        style={{ backgroundColor }}
                      >
                        {bit}
                        {stage === 5 && index === activeAndIndex && (
                          <span
                            aria-hidden="true"
                            className="character-highlight and-moving-bit-copy"
                            style={{ backgroundColor }}
                          >
                            {bit}
                          </span>
                        )}
                      </span>
                      {stage >= 6 &&
                        (index + 1) % 8 === 0 &&
                        index < 31 &&
                        (index + 1) / 8 <= delimiterCount && (
                          <span aria-hidden="true">.</span>
                        )}
                    </span>
                  )
                },
              )
            ) : maskBits !== '' && stage >= 4 ? (
              <>
                {Number(maskBits) > 0 && (
                  <span
                    className="character-highlight"
                    style={{ backgroundColor: segmentColors[4] }}
                  >
                    {'1'.repeat(Number(maskBits))}
                  </span>
                )}
                {paddedZeroCount > 0 && (
                  <span
                    className="character-highlight"
                    style={{ backgroundColor: paddingColor }}
                  >
                    {'0'.repeat(paddedZeroCount)}
                  </span>
                )}
              </>
            ) : maskBits !== '' ? (
              <span
                className="character-highlight"
                style={{ backgroundColor: segmentColors[4] }}
              >
                {maskBitsDisplay}
              </span>
            ) : null}
          </output>
        </div>
        <div className="conversion-actions">
          <div className="speed-up-slot">
            {isAnimating && canSpeedUp && (
              <button className="speed-up-button" type="button" onClick={speedUp}>Speed Up</button>
            )}
          </div>
          <div className="primary-action-slot">
            {!isAnimating && (stage < 7 ? (
              <button
                className={stage > 0 ? 'keep-going-button' : undefined}
                type="button"
                onClick={keepGoing}
                disabled={stage === 0 && (!text || !isMaskComplete)}
              >
                {stage === 0 ? 'Visualize' : 'Keep Going'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOctets(['', '', '', ''])
                  setMaskBits('')
                  setAnimatedMaskBits('')
                  setPaddingColor('')
                  setPaddedZeroCount(0)
                  setAndResult('')
                  setActiveAndIndex(-1)
                  setDelimiterCount(0)
                  setDecimalOctets([])
                  setDecimalMaskOctets([])
                  setRevealedLabelLength(0)
                  handleTextChange('')
                }}
              >
                Start Over
              </button>
            ))}
          </div>
        </div>
      </main>
      <footer className="github-footer">
        <span>by Edwin Fredy</span>
        <a
          href="https://github.com/edwinfredy/base64-visualizer"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View this project on GitHub"
          >
          <svg
            height="25"
            viewBox="0 0 16 16"
            width="25"
            aria-hidden="true"
            >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.22.48-2.69-1.06-2.69-1.06-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.71 1.21 1.87.86 2.33.66.07-.52.28-.86.51-1.06-1.78-.2-3.64-.89-3.64-3.96 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 4.08c.68 0 1.36.09 2 .27 1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.08-1.87 3.76-3.65 3.96.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
          </svg>
        </a>
      </footer>
    </>
  )
}

export default App
