import { useState, useCallback, useRef } from 'react'
import './App.css'

// Types
type Language = 'en' | 'hi' | 'te'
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
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
]

const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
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

function LanguageSelector({
  selectedLanguage,
  onChange,
  label = 'Your Language',
}: {
  selectedLanguage: Language
  onChange: (lang: Language) => void
  label?: string
}) {
  return (
    <div className="language-selector">
      <label className="selector-label">{label}</label>
      <div className="selector-options">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            className={`selector-option ${selectedLanguage === lang.code ? 'active' : ''}`}
            onClick={() => onChange(lang.code)}
            aria-pressed={selectedLanguage === lang.code}
          >
            <span className="flag">{lang.flag}</span>
            <span className="name">{lang.nativeName}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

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

  const handleMouseUp = useCallback(() => {
    if (disabled || isProcessing) return
    onTapEnd()
  }, [disabled, isProcessing, onTapEnd])

  const handleMouseLeave = useCallback(() => {
    if (disabled || isProcessing) return
    onTapEnd()
  }, [disabled, isProcessing, onTapEnd])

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
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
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
  currentUserLanguage,
  onLeave,
}: {
  roomCode: string
  currentUserLanguage: Language
  onLeave: () => void
}) {
  return (
    <header className="room-header">
      <div className="room-info">
        <span className="room-code">Room: <strong>{roomCode}</strong></span>
        <span className="current-language">
          Your language: {LANGUAGES.find(l => l.code === currentUserLanguage)?.flag} {LANGUAGE_NAMES[currentUserLanguage]}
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
  userLanguage,
  participants,
  subtitles,
  micState,
  translationEnabled,
  statusMessage,
  generatedAudioUrl,
  onLeave,
  onMicStart,
  onMicEnd,
  onTranslationToggle,
}: {
  roomCode: string
  userLanguage: Language
  participants: Participant[]
  subtitles: SubtitleEntry[]
  micState: 'idle' | 'recording' | 'processing' | 'disabled'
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
      <RoomHeader roomCode={roomCode} currentUserLanguage={userLanguage} onLeave={onLeave} />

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
              {micState === 'recording'
                ? 'Recording Hindi... release to translate'
                : micState === 'processing'
                  ? 'Your speech is being translated...'
                  : 'Press and hold to speak in Hindi'}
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
  selectedLanguage,
  onLanguageChange,
  roomCode,
  onRoomCodeChange,
  onCreateRoom,
  onJoinRoom,
  isCreating,
  isJoining,
  userName,
  onUserNameChange,
}: {
  selectedLanguage: Language
  onLanguageChange: (lang: Language) => void
  roomCode: string
  onRoomCodeChange: (code: string) => void
  onCreateRoom: () => void
  onJoinRoom: () => void
  isCreating: boolean
  isJoining: boolean
  userName: string
  onUserNameChange: (name: string) => void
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
          <LanguageSelector
            selectedLanguage={selectedLanguage}
            onChange={onLanguageChange}
            label="Select Your Language"
          />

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
        </main>
      </div>
    </div>
  )
}

// Main App Component
function App() {
  const [view, setView] = useState<View>('landing')
  const [userName, setUserName] = useState('')
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('en')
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
  const [statusMessage, setStatusMessage] = useState('')
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null)

  const processRecordedAudio = useCallback(async (audioBlob: Blob, extension: string) => {
    setMicState('processing')
    setStatusMessage('Sending your speech to the local AI pipeline...')

    try {
      const formData = new FormData()
      formData.append('file', audioBlob, `bolbridge-recording.${extension}`)

      const response = await fetch('/api/process-audio', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Audio processing failed.')
      }

      const currentUser = participants.find((participant) => participant.isCurrentUser)
      if (!currentUser) {
        throw new Error('Could not identify the current room participant.')
      }

      const newEntry: SubtitleEntry = {
        id: generateId(),
        participantId: currentUser.id,
        participantName: currentUser.name,
        originalText: data.original_text,
        translatedText: data.translated_text,
        timestamp: new Date(),
        isCurrentUser: true,
      }

      setSubtitles((previous) => [...previous, newEntry])

      const audioResponse = await fetch(`${data.audio_url}`)
      if (!audioResponse.ok) {
        throw new Error('Translation succeeded, but generated audio could not be loaded.')
      }

      const audioBlobResponse = await audioResponse.blob()
      const objectUrl = URL.createObjectURL(audioBlobResponse)

      setGeneratedAudioUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous)
        return objectUrl
      })

      setStatusMessage('Translation complete. Your Telugu voice is ready.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.'
      setStatusMessage(`Error: ${message}`)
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
        language: selectedLanguage,
        isCurrentUser: true,
        isSpeaking: false,
      }

      setParticipants([currentUser])
      setView('room')
      setIsCreating(false)
    }, 800)
  }, [userName, selectedLanguage])

  const handleJoinRoom = useCallback(() => {
    if (!userName.trim() || roomCode.length !== 6) return
    setIsJoining(true)

    // Simulate joining room
    setTimeout(() => {
      setRoomId(roomCode.toUpperCase())

      const currentUser: Participant = {
        id: generateId(),
        name: userName.trim(),
        language: selectedLanguage,
        isCurrentUser: true,
        isSpeaking: false,
      }

      // Simulate another participant already in room
      const otherParticipant: Participant = {
        id: generateId(),
        name: 'Demo User',
        language: selectedLanguage === 'en' ? 'hi' : 'en',
        isCurrentUser: false,
        isSpeaking: false,
      }

      setParticipants([currentUser, otherParticipant])
      setView('room')
      setIsJoining(false)
    }, 800)
  }, [userName, roomCode, selectedLanguage])

  const handleLeaveRoom = useCallback(() => {
    setView('landing')
    setRoomId(null)
    setRoomCode('')
    setParticipants([])
    setSubtitles([])
    setMicState('idle')
    setStatusMessage('')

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

    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state === 'recording') {
      recorder.stop()
    }
  }, [])

  const handleMicStart = useCallback(async () => {
    if (micState === 'recording' || micState === 'processing') return

    if (selectedLanguage !== 'hi') {
      setStatusMessage('The current AI pipeline supports Hindi speech only. Select Hindi as your language.')
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setStatusMessage('Your browser does not support microphone recording.')
      return
    }

    try {
      setStatusMessage('Requesting microphone permission...')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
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

      recorder.onstop = () => {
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
      setMicState('recording')
      setStatusMessage('Recording Hindi speech...')

      micTimeoutRef.current = setTimeout(() => {
        handleMicEnd()
      }, 10000)
    } catch (error) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
      setMicState('idle')

      const message = error instanceof Error ? error.message : 'Microphone access failed.'
      setStatusMessage(`Microphone error: ${message}`)
    }
  }, [micState, selectedLanguage, processRecordedAudio, handleMicEnd])

  const handleTranslationToggle = useCallback((enabled: boolean) => {
    setTranslationEnabled(enabled)
  }, [])

  // Render based on view
  if (view === 'landing') {
    return (
      <LandingPage
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        roomCode={roomCode}
        onRoomCodeChange={setRoomCode}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        isCreating={isCreating}
        isJoining={isJoining}
        userName={userName}
        onUserNameChange={setUserName}
      />
    )
  }

  return (
    <MeetingRoom
      roomCode={roomId || ''}
      userLanguage={selectedLanguage}
      participants={participants}
      subtitles={subtitles}
      micState={micState}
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