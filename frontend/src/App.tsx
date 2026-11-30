import { useState, useCallback, useRef, useEffect } from 'react'
import './App.css'

// Types
type Language = 'hi' | 'te'
type View = 'landing' | 'room'

interface LanguageOption {
  code: Language
  name: string
  nativeName: string
  flag: string
}

interface Participant {
  id: string
  name: string
  language: Language
  isCurrentUser: boolean
  isSpeaking: boolean
}

interface SubtitleEntry {
  id: string
  participantId: string
  participantName: string
  originalText: string
  translatedText: string
  timestamp: Date
  isCurrentUser: boolean
}

const LANGUAGES: LanguageOption[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
]

const LANGUAGE_NAMES: Record<Language, string> = {
  hi: 'Hindi',
  te: 'Telugu',
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

// Components

function RoomCodeInput({
  value,
  onChange,
  onSubmit,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
}) {
  return (
    <form className="room-code-form" onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <label className="selector-label">Room Code</label>
      <div className="input-group">
        <input
          type="text"
          value={value.toUpperCase()}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="ABC123"
          maxLength={6}
          disabled={disabled}
          className="room-code-input"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary" disabled={disabled || value.length !== 6}>
          Join Room
        </button>
      </div>
    </form>
  )
}

function CreateRoomButton({
  onClick,
  disabled,
}: {
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button className="btn btn-primary create-room-btn" onClick={onClick} disabled={disabled}>
      <span className="btn-icon">➕</span>
      <span>Create Room</span>
    </button>
  )
}

function ParticipantCard({
  participant,
}: {
  participant: Participant
}) {
  const languageName = LANGUAGE_NAMES[participant.language]

  return (
    <div className={`participant-card ${participant.isCurrentUser ? 'current-user' : ''} ${participant.isSpeaking ? 'speaking' : ''}`}>
      <div className="participant-avatar">
        {participant.isCurrentUser ? '👤' : '👤'}
        {participant.isSpeaking && <span className="speaking-indicator" aria-label="Speaking" />}
      </div>
      <div className="participant-info">
        <div className="participant-name">
          {participant.name}
          {participant.isCurrentUser && <span className="you-badge">You</span>}
        </div>
        <div className="participant-language">
          <span className="lang-flag">{LANGUAGES.find(l => l.code === participant.language)?.flag}</span>
          {languageName}
        </div>
      </div>
    </div>
  )
}

function MicButton({
  state,
  onTapStart,
  onTapEnd,
  disabled,
}: {
  state: 'idle' | 'recording' | 'processing' | 'disabled'
  onTapStart: () => void
  onTapEnd: () => void
  disabled?: boolean
}) {
  const isRecording = state === 'recording'
  const isProcessing = state === 'processing'

  const handleMouseDown = useCallback(() => {
    if (disabled || isProcessing) return
    onTapStart()
  }, [disabled, isProcessing, onTapStart])

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (disabled || isProcessing) return
    onTapEnd()
  }, [disabled, isProcessing, onTapEnd])

  useEffect(() => {
    if (!isRecording) return

    const handleWindowMouseUp = () => {
      onTapEnd()
    }

    window.addEventListener('mouseup', handleWindowMouseUp)
    return () => {
      window.removeEventListener('mouseup', handleWindowMouseUp)
    }
  }, [isRecording, onTapEnd])

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (disabled || isProcessing) return
    onTapStart()
  }, [disabled, isProcessing, onTapStart])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (disabled || isProcessing) return
    onTapEnd()
  }, [disabled, isProcessing, onTapEnd])

  const handleTouchCancel = useCallback((e: React.TouchEvent) => {
    e.preventDefault()
    if (disabled || isProcessing) return
    onTapEnd()
  }, [disabled, isProcessing, onTapEnd])

  let label = 'Tap to Talk'
  let ariaLabel = 'Tap to start recording'

  if (isRecording) {
    label = 'Recording...'
    ariaLabel = 'Recording in progress, release to stop'
  } else if (isProcessing) {
    label = 'Processing...'
    ariaLabel = 'Processing your speech'
  } else if (disabled) {
    label = 'Unavailable'
    ariaLabel = 'Microphone unavailable'
  }

  return (
    <button
      className={`mic-button ${state}`}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      disabled={disabled || isProcessing}
      aria-label={ariaLabel}
      aria-pressed={isRecording}
    >
      <span className="mic-icon" aria-hidden="true">
        {isRecording ? '🔴' : isProcessing ? '⏳' : '🎤'}
      </span>
      <span className="mic-label">{label}</span>
      {isRecording && <span className="recording-pulse" aria-hidden="true" />}
    </button>
  )
}

function SubtitlePanel({
  title,
  entries,
  emptyMessage,
  textField,
}: {
  title: string
  entries: SubtitleEntry[]
  emptyMessage: string
  textField: 'originalText' | 'translatedText'
}) {
  return (
    <div className="subtitle-panel">
      <div className="panel-header">
        <h3 className="panel-title">{title}</h3>
      </div>
      <div className="panel-content">
        {entries.length === 0 ? (
          <p className="empty-message">{emptyMessage}</p>
        ) : (
          <div className="subtitle-list">
            {entries.map((entry) => (
              <div key={entry.id} className="subtitle-entry">
                <div className="subtitle-meta">
                  <span className="subtitle-speaker">
                    {entry.participantName}
                    {entry.isCurrentUser && <span className="you-badge">You</span>}
                  </span>
                  <span className="subtitle-time">{formatTime(entry.timestamp)}</span>
                </div>
                <div className="subtitle-text">{entry[textField]}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TranslationToggle({
  enabled,
  onChange,
}: {
  enabled: boolean
  onChange: (enabled: boolean) => void
}) {
  return (
    <label className="translation-toggle">
      <input
        type="checkbox"
        checked={enabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-slider" aria-hidden="true"></span>
      <span className="toggle-label">
        {enabled ? 'Translation ON' : 'Translation OFF'}
      </span>
    </label>
  )
}

function RoomHeader({
  roomCode,
  onLeave,
}: {
  roomCode: string
  onLeave: () => void
}) {
  return (
    <header className="room-header">
      <div className="room-info">
        <span className="room-code">Room: <strong>{roomCode}</strong></span>
        <span className="pipeline-indicator">
          <span className="pipeline-step">
            <span className="flag">🇮🇳</span>
            <span className="lang-name">Hindi</span>
          </span>
          <span className="pipeline-arrow" aria-hidden="true">→</span>
          <span className="pipeline-step">
            <span className="flag">🇮🇳</span>
            <span className="lang-name">Telugu</span>
          </span>
        </span>
      </div>
      <button className="btn btn-secondary leave-btn" onClick={onLeave}>
        Leave Room
      </button>
    </header>
  )
}

function ParticipantsPanel({
  participants,
}: {
  participants: Participant[]
}) {
  return (
    <div className="participants-panel">
      <h3 className="panel-title">Participants</h3>
      <div className="participants-grid">
        {participants.map((p) => (
          <ParticipantCard key={p.id} participant={p} />
        ))}
      </div>
    </div>
  )
}

function SubtitlePanels({
  subtitles,
  translationEnabled,
}: {
  subtitles: SubtitleEntry[]
  translationEnabled: boolean
}) {
  return (
    <div className="subtitle-panels">
      <SubtitlePanel
        title="Original — Hindi"
        entries={subtitles}
        emptyMessage="Speak in Hindi to see your original words here"
        textField="originalText"
      />
      {translationEnabled && (
        <SubtitlePanel
          title="Translated — Telugu"
          entries={subtitles}
          emptyMessage="Your Telugu translation will appear here"
          textField="translatedText"
        />
      )}
    </div>
  )
}

function MeetingRoom({
  roomCode,
  participants,
  subtitles,
  micState,
  aiPipelineLoaded,
  translationEnabled,
  statusMessage,
  generatedAudioUrl,
  onLeave,
  onMicStart,
  onMicEnd,
  onTranslationToggle,
}: {
  roomCode: string
  participants: Participant[]
  subtitles: SubtitleEntry[]
  micState: 'idle' | 'recording' | 'processing' | 'disabled'
  aiPipelineLoaded: boolean | null
  translationEnabled: boolean
  statusMessage: string
  generatedAudioUrl: string | null
  onLeave: () => void
  onMicStart: () => void
  onMicEnd: () => void
  onTranslationToggle: (enabled: boolean) => void
}) {
  return (
    <main className="meeting-room">
      <RoomHeader roomCode={roomCode} onLeave={onLeave} />

      <div className="room-content">
        <aside className="sidebar">
          <ParticipantsPanel participants={participants} />

          <div className="controls-section">
            <TranslationToggle enabled={translationEnabled} onChange={onTranslationToggle} />
          </div>
        </aside>

        <div className="main-area">
          <SubtitlePanels
            subtitles={subtitles}
            translationEnabled={translationEnabled}
          />

          <div className="mic-section">
            <MicButton
              state={micState}
              onTapStart={onMicStart}
              onTapEnd={onMicEnd}
              disabled={micState === 'disabled'}
            />
            <p className="mic-hint">
              {micState === 'disabled'
                ? aiPipelineLoaded === null
                  ? 'Checking voice translation availability...'
                  : 'Voice translation is currently unavailable. AI models are not ready.'
                : micState === 'recording'
                  ? 'Recording Hindi... release to translate (max 60s)'
                  : micState === 'processing'
                    ? 'Your speech is being translated...'
                    : 'Press and hold to speak in Hindi (up to 60s)'}
            </p>

            {statusMessage && (
              <p className="mic-hint" role="status">{statusMessage}</p>
            )}

            {generatedAudioUrl && (
              <div className="generated-audio">
                <p className="mic-hint">Generated Telugu voice</p>
                <audio controls src={generatedAudioUrl}>
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

function LandingPage({
  roomCode,
  onRoomCodeChange,
  onCreateRoom,
  onJoinRoom,
  isCreating,
  isJoining,
  userName,
  onUserNameChange,
  aiPipelineLoaded,
}: {
  roomCode: string
  onRoomCodeChange: (code: string) => void
  onCreateRoom: () => void
  onJoinRoom: () => void
  isCreating: boolean
  isJoining: boolean
  userName: string
  onUserNameChange: (name: string) => void
  aiPipelineLoaded: boolean | null
}) {
  return (
    <div className="landing-page">
      <div className="landing-container">
        <header className="landing-header">
          <div className="logo">
            <span className="logo-icon" aria-hidden="true">🌉</span>
            <span className="logo-text">BolBridge</span>
          </div>
          <p className="tagline">Speak your language. Understand everyone.</p>
        </header>

        <main className="landing-main">
          <div className="pipeline-indicator">
            <span className="pipeline-step">
              <span className="flag">🇮🇳</span>
              <span className="lang-name">Hindi</span>
            </span>
            <span className="pipeline-arrow" aria-hidden="true">→</span>
            <span className="pipeline-step">
              <span className="flag">🇮🇳</span>
              <span className="lang-name">Telugu</span>
            </span>
            <span className="pipeline-label">(voice → text → translation → voice)</span>
          </div>

          <div className="name-input-group">
            <label className="selector-label">Your Name</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => onUserNameChange(e.target.value)}
              placeholder="Enter your name"
              className="name-input"
              maxLength={20}
              autoFocus
            />
          </div>

          <div className="action-buttons">
            <CreateRoomButton
              onClick={onCreateRoom}
              disabled={isCreating || !userName.trim()}
            />
            <div className="divider">or</div>
            <RoomCodeInput
              value={roomCode}
              onChange={onRoomCodeChange}
              onSubmit={onJoinRoom}
              disabled={isJoining}
            />
          </div>

          <p className="landing-note">
            <strong>Current AI support:</strong> Record Hindi speech to receive a Telugu translation
            and generated Telugu voice. This is a turn-based interpreter prototype.
          </p>

          {aiPipelineLoaded === false && (
            <p className="landing-note" role="status">
              <strong>Voice AI unavailable:</strong> The translation pipeline is currently offline.
              You can still open a room to view the interface, but speech recording is disabled.
            </p>
          )}
        </main>
      </div>
    </div>
  )
}

// Main App Component
function App() {
  const [view, setView] = useState<View>('landing')
  const [userName, setUserName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [roomId, setRoomId] = useState<string | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([])
  const [micState, setMicState] = useState<'idle' | 'recording' | 'processing' | 'disabled'>('idle')
  const [translationEnabled, setTranslationEnabled] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  const micTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const isStartingRef = useRef(false)
  const shouldStopAfterStartRef = useRef(false)
  const micRequestIdRef = useRef(0)
  const MAX_RECORDING_MS = 60000
  const [statusMessage, setStatusMessage] = useState('')
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null)
  const [aiPipelineLoaded, setAiPipelineLoaded] = useState<boolean | null>(null)

  useEffect(() => {
    let isMounted = true

    const checkHealth = async () => {
      try {
        const response = await fetch('/health', { cache: 'no-store' })
        if (!response.ok) {
          if (isMounted) setAiPipelineLoaded(false)
          return
        }
        const data = (await response.json()) as { ai_pipeline_loaded?: boolean }
        if (isMounted) {
          setAiPipelineLoaded(Boolean(data.ai_pipeline_loaded))
        }
      } catch {
        if (isMounted) {
          setAiPipelineLoaded(false)
        }
      }
    }

    void checkHealth()
    const intervalId = setInterval(() => {
      void checkHealth()
    }, 10000)

    return () => {
      isMounted = false
      clearInterval(intervalId)
    }
  }, [])

  // Fixed pipeline: Hindi → Telugu (only supported direction for MVP)
  const SOURCE_LANGUAGE: Language = 'hi'
  const TARGET_LANGUAGE: Language = 'te'

  const processRecordedAudio = useCallback(async (audioBlob: Blob, extension: string) => {
    setMicState('processing')
    setStatusMessage('Sending your speech to the local AI pipeline...')

    try {
      const formData = new FormData()
      formData.append('file', audioBlob, `bolbridge-recording.${extension}`)
      formData.append('source_language', SOURCE_LANGUAGE)
      formData.append('target_language', TARGET_LANGUAGE)

      const response = await fetch('/api/process-audio', {
        method: 'POST',
        body: formData,
      })

      const data = (await response.json().catch(() => ({}))) as {
        detail?: string
        original_text?: string
        translated_text?: string
        audio_url?: string | null
      }

      if (!response.ok) {
        if (response.status === 503) {
          setAiPipelineLoaded(false)
          throw new Error('Voice translation is currently unavailable. Please try again later.')
        }
        if (response.status === 413) {
          throw new Error('Recording is too large to process (max 5 MB). Please record a shorter clip.')
        }
        if (response.status === 400) {
          throw new Error('Unsupported audio format. Please try recording again.')
        }
        if (response.status === 422 && typeof data.detail === 'string' && data.detail.trim()) {
          throw new Error(data.detail)
        }
        throw new Error('Could not process your speech right now. Please try again.')
      }

      const currentUser = participants.find((participant) => participant.isCurrentUser)
      if (!currentUser) {
        throw new Error('Could not identify the current room participant.')
      }

      const newEntry: SubtitleEntry = {
        id: generateId(),
        participantId: currentUser.id,
        participantName: currentUser.name,
        originalText: data.original_text ?? '',
        translatedText: data.translated_text ?? '',
        timestamp: new Date(),
        isCurrentUser: true,
      }

      setSubtitles((previous) => [...previous, newEntry])

      if (data.audio_url) {
        const audioResponse = await fetch(data.audio_url)
        if (!audioResponse.ok) throw new Error('Generated audio could not be loaded.')
        const audioBlobResponse = await audioResponse.blob()
        const objectUrl = URL.createObjectURL(audioBlobResponse)
        setGeneratedAudioUrl((previous) => {
          if (previous) URL.revokeObjectURL(previous)
          return objectUrl
        })
      } else {
        setGeneratedAudioUrl(null)
      }

      setStatusMessage(data.audio_url ? 'Translation complete. Telugu voice is ready.' : 'Translation complete. Voice output is not available for this target language yet.')
    } catch (error) {
      if (error instanceof TypeError) {
        setStatusMessage('Unable to reach the translation service. Please check your connection and try again.')
      } else {
        const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.'
        setStatusMessage(message)
      }
    } finally {
      setMicState('idle')
    }
  }, [participants])

  const handleCreateRoom = useCallback(() => {
    if (!userName.trim()) return
    setIsCreating(true)

    // Simulate room creation
    setTimeout(() => {
      const newRoomId = generateId().toUpperCase().substring(0, 6)
      setRoomId(newRoomId)
      setRoomCode(newRoomId)

      const currentUser: Participant = {
        id: generateId(),
        name: userName.trim(),
        language: 'hi' as Language,
        isCurrentUser: true,
        isSpeaking: false,
      }

      setParticipants([currentUser])
      setView('room')
      setIsCreating(false)
    }, 800)
  }, [userName])

  const handleJoinRoom = useCallback(() => {
    if (!userName.trim() || roomCode.length !== 6) return
    setIsJoining(true)

    // Simulate joining room
    setTimeout(() => {
      setRoomId(roomCode.toUpperCase())

      const currentUser: Participant = {
        id: generateId(),
        name: userName.trim(),
        language: 'hi' as Language,
        isCurrentUser: true,
        isSpeaking: false,
      }

      // Simulate another participant already in room (Telugu speaker)
      const otherParticipant: Participant = {
        id: generateId(),
        name: 'Demo User',
        language: 'te' as Language,
        isCurrentUser: false,
        isSpeaking: false,
      }

      setParticipants([currentUser, otherParticipant])
      setView('room')
      setIsJoining(false)
    }, 800)
  }, [userName, roomCode])

  const handleLeaveRoom = useCallback(() => {
    micRequestIdRef.current += 1
    setView('landing')
    setRoomId(null)
    setRoomCode('')
    setParticipants([])
    setSubtitles([])
    setMicState('idle')
    setStatusMessage('')
    isStartingRef.current = false
    shouldStopAfterStartRef.current = false

    if (micTimeoutRef.current) {
      clearTimeout(micTimeoutRef.current)
      micTimeoutRef.current = null
    }

    const recorder = mediaRecorderRef.current
    if (recorder) {
      recorder.onstop = null
      if (recorder.state === 'recording') recorder.stop()
    }

    mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
    mediaRecorderRef.current = null

    setGeneratedAudioUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous)
      return null
    })
  }, [])

  const handleMicEnd = useCallback(() => {
    if (micTimeoutRef.current) {
      clearTimeout(micTimeoutRef.current)
      micTimeoutRef.current = null
    }

    if (isStartingRef.current) {
      shouldStopAfterStartRef.current = true
      return
    }

    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state === 'recording') {
      recorder.stop()
    }
  }, [])

  const handleMicStart = useCallback(async () => {
    if (
      !aiPipelineLoaded ||
      isStartingRef.current ||
      mediaRecorderRef.current ||
      micState === 'recording' ||
      micState === 'processing' ||
      micState === 'disabled'
    ) {
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatusMessage('Your browser does not support microphone recording.')
      return
    }

    const requestId = ++micRequestIdRef.current
    isStartingRef.current = true
    shouldStopAfterStartRef.current = false

    try {
      setStatusMessage('Requesting microphone permission...')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      if (requestId !== micRequestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        isStartingRef.current = false
        shouldStopAfterStartRef.current = false
        return
      }

      if (shouldStopAfterStartRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        isStartingRef.current = false
        shouldStopAfterStartRef.current = false
        setMicState('idle')
        setStatusMessage('Recording stopped before any audio was captured. Hold the button while speaking.')
        return
      }

      mediaStreamRef.current = stream

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
          ? 'audio/ogg;codecs=opus'
          : ''

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      recorder.onerror = () => {
        if (micTimeoutRef.current) {
          clearTimeout(micTimeoutRef.current)
          micTimeoutRef.current = null
        }
        isStartingRef.current = false
        shouldStopAfterStartRef.current = false
        stream.getTracks().forEach((track) => track.stop())
        mediaStreamRef.current = null
        mediaRecorderRef.current = null
        setMicState('idle')
        setStatusMessage('Microphone recording failed. Please try again.')
      }

      recorder.onstop = () => {
        if (micTimeoutRef.current) {
          clearTimeout(micTimeoutRef.current)
          micTimeoutRef.current = null
        }

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })

        const extension = recorder.mimeType.includes('ogg') ? 'ogg'
          : recorder.mimeType.includes('mp4') ? 'mp4'
          : 'webm'

        stream.getTracks().forEach((track) => track.stop())
        mediaStreamRef.current = null
        mediaRecorderRef.current = null

        if (blob.size === 0) {
          setMicState('idle')
          setStatusMessage('No audio was captured. Please try again.')
          return
        }

        void processRecordedAudio(blob, extension)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      isStartingRef.current = false
      setMicState('recording')
      setStatusMessage('Recording Hindi speech... release when finished.')

      micTimeoutRef.current = setTimeout(() => {
        setStatusMessage('Maximum 60-second recording length reached. Processing your speech...')
        handleMicEnd()
      }, MAX_RECORDING_MS)
    } catch (error) {
      isStartingRef.current = false
      shouldStopAfterStartRef.current = false
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
      mediaRecorderRef.current = null
      setMicState('idle')

      if (requestId !== micRequestIdRef.current) {
        return
      }

      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setStatusMessage('Microphone permission was denied. Please allow microphone access in your browser.')
      } else if (error instanceof DOMException && error.name === 'NotFoundError') {
        setStatusMessage('No microphone was found on this device.')
      } else {
        setStatusMessage('Could not access your microphone. Please check your browser permissions.')
      }
    }
  }, [aiPipelineLoaded, micState, processRecordedAudio, handleMicEnd])

  const handleTranslationToggle = useCallback((enabled: boolean) => {
    setTranslationEnabled(enabled)
  }, [])

  const effectiveMicState = aiPipelineLoaded ? micState : 'disabled'

  // Render based on view
  if (view === 'landing') {
    return (
      <LandingPage
        roomCode={roomCode}
        onRoomCodeChange={setRoomCode}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        isCreating={isCreating}
        isJoining={isJoining}
        userName={userName}
        onUserNameChange={setUserName}
        aiPipelineLoaded={aiPipelineLoaded}
      />
    )
  }

  return (
    <MeetingRoom
      roomCode={roomId || ''}
      participants={participants}
      subtitles={subtitles}
      micState={effectiveMicState}
      aiPipelineLoaded={aiPipelineLoaded}
      translationEnabled={translationEnabled}
      statusMessage={statusMessage}
      generatedAudioUrl={generatedAudioUrl}
      onLeave={handleLeaveRoom}
      onMicStart={handleMicStart}
      onMicEnd={handleMicEnd}
      onTranslationToggle={handleTranslationToggle}
    />
  )
}

export default App