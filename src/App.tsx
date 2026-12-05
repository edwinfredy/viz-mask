import { useEffect, useRef, useState } from 'react'
import './App.css'

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function createHighlightColor() {
  return `hsl(${Math.floor(Math.random() * 360)} 75% 84%)`
}

function App() {
  const [text, setText] = useState('')
  const [octets, setOctets] = useState(['', '', '', ''])
  const [maskBits, setMaskBits] = useState('')
  const [visualizedText, setVisualizedText] = useState('')
  const [characterColors, setCharacterColors] = useState<string[]>([])
  const [sextetColors, setSextetColors] = useState<string[]>([])
  const [finalPaddingColor, setFinalPaddingColor] = useState('')
  const [encodedGroupCount, setEncodedGroupCount] = useState(0)
  const [binarySegments, setBinarySegments] = useState<string[]>([])
  const [binaryConvertedCount, setBinaryConvertedCount] = useState(0)
  const [mergedSegmentCount, setMergedSegmentCount] = useState(0)
  const [binaryPaddingNeeded, setBinaryPaddingNeeded] = useState(false)
  const [finalPaddingNeeded, setFinalPaddingNeeded] = useState(false)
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
    'Dividing Into Groups of 6 Bits',
    'Padding Last Group to Make 6 Bits (if needed)',
    'Converting Groups to Decimal',
    'Mapping Decimals to Base64 Characters',
    'Adding Final Padding (if needed)',
    'Removing Spaces',
  ]
  const divisionGroups = visualizedText.split(' ')
  const hasFinalPadding =
    stage === 7 && divisionGroups[divisionGroups.length - 1].startsWith('=')
  const base64GroupCount = divisionGroups.length - (hasFinalPadding ? 1 : 0)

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

  function delay() {
    if (skipRemainingDelaysRef.current) return Promise.resolve()

    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        pendingDelayRef.current = null
        pendingDelayTimerRef.current = null
        resolve()
      }, 500)
      timers.current.push(timer)
      pendingDelayRef.current = resolve
      pendingDelayTimerRef.current = timer
    })
  }

  function handleTextChange(value: string) {
    if (isAnimating) return
    const previousCharacters = Array.from(text)
    const nextCharacters = Array.from(value)
    let unchangedPrefixLength = 0
    while (
      unchangedPrefixLength < previousCharacters.length &&
      unchangedPrefixLength < nextCharacters.length &&
      previousCharacters[unchangedPrefixLength] === nextCharacters[unchangedPrefixLength]
    ) {
      unchangedPrefixLength += 1
    }

    let unchangedSuffixLength = 0
    while (
      unchangedSuffixLength < previousCharacters.length - unchangedPrefixLength &&
      unchangedSuffixLength < nextCharacters.length - unchangedPrefixLength &&
      previousCharacters[previousCharacters.length - unchangedSuffixLength - 1] ===
        nextCharacters[nextCharacters.length - unchangedSuffixLength - 1]
    ) {
      unchangedSuffixLength += 1
    }

    const newCharacterCount =
      nextCharacters.length - unchangedPrefixLength - unchangedSuffixLength
    const nextCharacterColors = [
      ...characterColors.slice(0, unchangedPrefixLength),
      ...Array.from({ length: newCharacterCount }, createHighlightColor),
      ...characterColors.slice(previousCharacters.length - unchangedSuffixLength),
    ]

    setText(value)
    setVisualizedText('')
    setCharacterColors(nextCharacterColors)
    setSextetColors([])
    setFinalPaddingColor('')
    setEncodedGroupCount(0)
    setBinarySegments([])
    setBinaryConvertedCount(0)
    setMergedSegmentCount(0)
    setBinaryPaddingNeeded(false)
    setFinalPaddingNeeded(false)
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
    handleTextChange(nextOctets.join('.'))
  }

  function handleMaskBitsChange(value: string) {
    if (isAnimating) return

    const digitsOnly = value.replace(/\D/g, '').slice(0, 2)
    setMaskBits(digitsOnly === '' ? '' : String(Math.min(Number(digitsOnly), 32)))
  }

  async function keepGoing() {
    if (isAnimating) return
    skipRemainingDelaysRef.current = false
    setCanSpeedUp(false)
    setIsAnimating(true)

    if (stage === 0) {
      setStage(1)
      const characters = Array.from(text)
      const binaryGroups: string[] = []
      setBinarySegments(characters)
      setBinaryConvertedCount(0)

      for (let index = 0; index < characters.length; index += 1) {
        await delay()
        const bytes = new TextEncoder().encode(characters[index])
        const characterBinary = Array.from(bytes, (byte) =>
          byte.toString(2).padStart(8, '0'),
        ).join('')
        binaryGroups.push(characterBinary)
        setBinarySegments([...binaryGroups, ...characters.slice(index + 1)])
        setBinaryConvertedCount(index + 1)
        const remainingText = characters.slice(index + 1).join('')
        setVisualizedText(`${binaryGroups.join(' ')}${remainingText ? ` ${remainingText}` : ''}`)
      }
    }

    else if (stage === 1) {
      setStage(2)
      setMergedSegmentCount(1)
      let animatedText = visualizedText
      const spaceCount = visualizedText.split(' ').length - 1
      for (let index = 0; index < spaceCount; index += 1) {
        await delay()
        animatedText = animatedText.replace(' ', '')
        setMergedSegmentCount(index + 2)
        setVisualizedText(animatedText)
      }
    }

    else if (stage === 2) {
      setStage(3)
      let animatedText = visualizedText
      const separatorCount = Math.floor((visualizedText.length - 1) / 6)
      setSextetColors(Array.from({ length: separatorCount }, createHighlightColor))
      for (let index = 0; index < separatorCount; index += 1) {
        await delay()
        const insertionIndex = (index + 1) * 6 + index
        animatedText = `${animatedText.slice(0, insertionIndex)} ${animatedText.slice(insertionIndex)}`
        setVisualizedText(animatedText)
      }
    }

    else if (stage === 3) {
      setStage(4)
      const groups = visualizedText.split(' ')
      const lastGroupIndex = groups.length - 1
      const paddingNeeded = groups[lastGroupIndex]
        ? 6 - groups[lastGroupIndex].length
        : 0
      setBinaryPaddingNeeded(paddingNeeded > 0)
      for (let index = 0; index < paddingNeeded; index += 1) {
        await delay()
        groups[lastGroupIndex] += '0'
        setVisualizedText(groups.join(' '))
      }
    }

    else if (stage === 4) {
      setStage(5)
      const groups = visualizedText.split(' ')
      for (let index = 0; index < groups.length; index += 1) {
        await delay()
        groups[index] = Number.parseInt(groups[index], 2).toString(10)
        setVisualizedText(groups.join(' '))
      }
    }

    else if (stage === 5) {
      setStage(6)
      const decimals = visualizedText.split(' ')
      let animatedText = visualizedText
      let offset = 0
      for (let index = 0; index < decimals.length; index += 1) {
        await delay()
        const decimal = decimals[index]
        const character = BASE64_ALPHABET.charAt(Number(decimal))
        const replacedLength = decimal.length
        animatedText = `${animatedText.slice(0, offset)}${character}${animatedText.slice(offset + replacedLength)}`
        setVisualizedText(animatedText)
        offset += character.length + (index < decimals.length - 1 ? 1 : 0)
      }
    }

    else if (stage === 6) {
      setStage(7)
      const base64CharacterCount = visualizedText.replace(/ /g, '').length
      setEncodedGroupCount(base64CharacterCount)
      const paddingNeeded = (4 - (base64CharacterCount % 4)) % 4
      setFinalPaddingNeeded(paddingNeeded > 0)
      setFinalPaddingColor(paddingNeeded > 0 ? createHighlightColor() : '')
      let animatedText = visualizedText
      for (let index = 0; index < paddingNeeded; index += 1) {
        await delay()
        animatedText += index === 0 ? ' =' : '='
        setVisualizedText(animatedText)
      }
    }

    else if (stage === 7) {
      setStage(8)
      let animatedText = visualizedText
      const spaceCount = visualizedText.split(' ').length - 1
      for (let index = 0; index < spaceCount; index += 1) {
        await delay()
        animatedText = animatedText.replace(' ', '')
        setVisualizedText(animatedText)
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

  let finalBase64CharacterIndex = 0
  const finalOutput = Array.from(visualizedText, (character, index) => {
    if (character === ' ') return character

    const isPadding = character === '='
    const backgroundColor = isPadding
      ? finalPaddingColor
      : finalBase64CharacterIndex < encodedGroupCount - 1
        ? sextetColors[finalBase64CharacterIndex]
        : characterColors[0]
    if (!isPadding) finalBase64CharacterIndex += 1

    return (
      <span
        className="character-highlight"
        key={index}
        style={{ backgroundColor }}
      >
        {character}
      </span>
    )
  })

  const isMaskComplete = octets.every(
    (octet) => octet !== '' && Number(octet) <= 255,
  ) && maskBits !== '' && Number(maskBits) <= 32

  return (
    <>
      <main className="text-entry">
        <h1>VizMask</h1>
        <h2>A Simple Network Subnet Mask Visualizer</h2>
        <label>Enter an IP Address:</label>
        <div className="address-input-region">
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
              ? Array.from(text, (character, index) => (
                  <span
                    className="character-highlight"
                    key={index}
                    style={{ backgroundColor: characterColors[index] }}
                  >
                    {character}
                  </span>
                ))
              : stage === 1
                ? binarySegments.map((segment, index) => (
                    <span key={index}>
                      {index > 0 && index <= binaryConvertedCount ? ' ' : ''}
                      <span
                        className="character-highlight"
                        style={{ backgroundColor: characterColors[index] }}
                      >
                        {segment}
                      </span>
                    </span>
                  ))
                : stage === 2
                    ? binarySegments.map((segment, index) => (
                        <span key={index}>
                          {index > 0 && index >= mergedSegmentCount ? ' ' : ''}
                          <span
                            className="character-highlight"
                            style={{
                              backgroundColor: characterColors[index < mergedSegmentCount ? 0 : index],
                            }}
                          >
                            {segment}
                          </span>
                        </span>
                      ))
                : stage === 3 || stage === 4 || stage === 5 || stage === 6 || stage === 7
                  ? divisionGroups.map((group, index) => (
                      <span key={index}>
                        {index > 0 && ' '}
                        <span
                          className="character-highlight"
                          style={{
                            backgroundColor:
                              stage === 7 && group.startsWith('=')
                                ? finalPaddingColor
                                : index < base64GroupCount - 1
                                  ? sextetColors[index]
                                  : characterColors[0],
                          }}
                        >
                          {group}
                        </span>
                      </span>
                    ))
                  : stage === 8
                    ? finalOutput
                  : visualizedText}
          </output>
        </div>
        {stage === 4 && !binaryPaddingNeeded && (
          <div className="encoding-complete">Padding not needed this time</div>
        )}
        {stage === 7 && !finalPaddingNeeded && (
          <div className="encoding-complete">Padding not needed this time</div>
        )}
        {stage === 8 && !isAnimating && (
          <div className="encoding-complete">Encoding Complete!</div>
        )}
        <div className="conversion-actions">
          <div className="speed-up-slot">
            {isAnimating && canSpeedUp && (
              <button className="speed-up-button" type="button" onClick={speedUp}>Speed Up</button>
            )}
          </div>
          <div className="primary-action-slot">
            {!isAnimating && (stage < 8 ? (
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
