import { useState, useEffect, useRef, FormEvent } from "react";
import {
  Book,
  BookOpen,
  Search,
  Gamepad2,
  Sun,
  Moon,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  Copy,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Award,
  Info,
  Check,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  Square,
  Bookmark,
  Trash2,
  Edit3,
  Share2,
  Download,
  History,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  ANTIGUO_TESTAMENTO,
  NUEVO_TESTAMENTO,
  getGeneratedVerses,
  THEMATIC_VERSES,
  searchOfflineBible,
  type Book as BibleBook,
  type Verse,
  type ThemeVerse,
  type SearchResult,
  type TriviaQuestion,
  type WordFillQuestion
} from "./bibleData";
import {
  EXTENDED_TRIVIA_QUESTIONS as TRIVIA_QUESTIONS,
  EXTENDED_WORDFILL_QUESTIONS as WORDFILL_QUESTIONS
} from "./extendedGamesData";
import confetti from "canvas-confetti";

export default function App() {
  // Global Navigation and Dark Mode States
  const [activeTab, setActiveTab] = useState<"lectura" | "busqueda" | "juegos" | "marcadores">("lectura");
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [fontSize, setFontSize] = useState<number>(18); // Default font size in pixels

  // Section 1.3: Bookmarks/Favorites State
  const [bookmarkedVerses, setBookmarkedVerses] = useState<{
    bookName: string;
    chapter: number;
    number: number;
    text: string;
  }[]>(() => {
    try {
      const saved = localStorage.getItem("rvr1960_bookmarks");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync bookmarks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("rvr1960_bookmarks", JSON.stringify(bookmarkedVerses));
    } catch (e) {
      console.error("Error saving bookmarks:", e);
    }
  }, [bookmarkedVerses]);

  const isBookmarked = (book: string, chapter: number, verseNum: number) => {
    return bookmarkedVerses.some(
      b => b.bookName === book && b.chapter === chapter && b.number === verseNum
    );
  };

  const toggleBookmark = (book: string, chapter: number, verse: Verse) => {
    if (isBookmarked(book, chapter, verse.number)) {
      setBookmarkedVerses(prev =>
        prev.filter(
          b => !(b.bookName === book && b.chapter === chapter && b.number === verse.number)
        )
      );
    } else {
      setBookmarkedVerses(prev => [
        ...prev,
        {
          bookName: book,
          chapter: chapter,
          number: verse.number,
          text: verse.text
        }
      ]);
    }
  };

  // --- NUEVAS HERRAMIENTAS DE PROGRESO, NOTAS, EXPORTADOR E INSPIRACIÓN DIARIA ---
  
  // 1. PROGRESO DE LECTURA DE CAPÍTULOS
  const [readChapters, setReadChapters] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("rvr1960_read_chapters");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("rvr1960_read_chapters", JSON.stringify(readChapters));
    } catch (e) {
      console.error("Error saving reading progress:", e);
    }
  }, [readChapters]);

  const isChapterRead = (book: string, chapter: number) => {
    return readChapters.includes(`${book}-${chapter}`);
  };

  const toggleChapterRead = (book: string, chapter: number) => {
    const key = `${book}-${chapter}`;
    setReadChapters(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const getReadingProgressStats = () => {
    const totalB = 1189; // 929 AT + 260 NT
    const totalAT = 929;
    const totalNT = 260;

    let readAT = 0;
    let readNT = 0;

    readChapters.forEach(key => {
      const [bName] = key.split("-");
      // Check if it belongs to Old Testament
      const isAt = ANTIGUO_TESTAMENTO.some(b => b.name === bName);
      if (isAt) {
        readAT++;
      } else {
        readNT++;
      }
    });

    const percentOverall = totalB > 0 ? (readChapters.length / totalB) * 100 : 0;
    const percentAT = totalAT > 0 ? (readAT / totalAT) * 100 : 0;
    const percentNT = totalNT > 0 ? (readNT / totalNT) * 100 : 0;

    return {
      readOverall: readChapters.length,
      totalB,
      percentOverall,
      readAT,
      totalAT,
      percentAT,
      readNT,
      totalNT,
      percentNT
    };
  };

  // 2. NOTAS EN VERSÍCULOS
  const [verseNotes, setVerseNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem("rvr1960_verse_notes");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("rvr1960_verse_notes", JSON.stringify(verseNotes));
    } catch (e) {
      console.error("Error saving verse notes:", e);
    }
  }, [verseNotes]);

  const getNoteKey = (book: string, chapter: number, verseNum: number) => {
    return `${book}-${chapter}-${verseNum}`;
  };

  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState<string>("");
  const [editingNoteReference, setEditingNoteReference] = useState<string>("");

  const saveNote = () => {
    if (!editingNoteKey) return;
    const textTrimmed = editingNoteText.trim();
    setVerseNotes(prev => {
      const updated = { ...prev };
      if (textTrimmed === "") {
        delete updated[editingNoteKey];
      } else {
        updated[editingNoteKey] = textTrimmed;
      }
      return updated;
    });
    setEditingNoteKey(null);
    setEditingNoteText("");
  };

  const deleteNote = (key: string) => {
    setVerseNotes(prev => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  };

  // 3. EXPORTADOR CANVA DE VERSÍCULOS
  const [exportingVerse, setExportingVerse] = useState<{
    bookName: string;
    chapter: number;
    number: number;
    text: string;
  } | null>(null);

  const [exporterBgStyle, setExporterBgStyle] = useState<"charcoal" | "sunset" | "gold" | "emerald" | "parchment">("charcoal");
  const [exporterAlign, setExporterAlign] = useState<"left" | "center" | "right">("center");
  const [exporterShowRef, setExporterShowRef] = useState<boolean>(true);
  const [exporterBorder, setExporterBorder] = useState<boolean>(true);

  // 4. VERSÍCULO DIARIO DIALOG/POPUP
  const DAILY_VERSES_POOL = [
    { book: "Josué", chapter: 1, verse: 9, text: "Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas." },
    { book: "Filipenses", chapter: 4, verse: 13, text: "Todo lo puedo en Cristo que me fortalece." },
    { book: "Salmos", chapter: 23, verse: 1, text: "Jehová es mi pastor; nada me faltará." },
    { book: "Isaías", chapter: 40, verse: 31, text: "Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán." },
    { book: "Mateo", chapter: 6, verse: 33, text: "Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas." },
    { book: "Romanos", chapter: 8, verse: 28, text: "Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados." },
    { book: "Juan", chapter: 3, verse: 16, text: "Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna." },
    { book: "Salmos", chapter: 91, verse: 1, text: "El que habita al abrigo del Altísimo Morará bajo la sombra del Omnipotente." },
    { book: "Juan", chapter: 14, verse: 6, text: "Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí." },
    { book: "Salmos", chapter: 46, verse: 1, text: "Dios es nuestro amparo y fortaleza, Nuestro pronto auxilio en las tribulaciones." },
    { book: "Isaías", chapter: 41, verse: 10, text: "No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia." },
    { book: "Proverbios", chapter: 3, verse: 5, text: "Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia." },
    { book: "Jeremías", chapter: 29, verse: 11, text: "Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis." },
    { book: "Salmos", chapter: 119, verse: 105, text: "Lámpara es a mis pies tu palabra, y lumbrera a mi camino." },
    { book: "Gálatas", chapter: 5, verse: 22, text: "Mas el fruto del Espíritu es amor, gozo, paz, paciencia, benignidad, bondad, fe, mansedumbre, templanza; contra tales cosas no hay ley." }
  ];

  const [dailyVerse, setDailyVerse] = useState<{ book: string; chapter: number; verse: number; text: string } | null>(null);
  const [showDailyPopup, setShowDailyPopup] = useState<boolean>(false);

  useEffect(() => {
    const today = new Date();
    const dayString = today.toDateString();
    
    // Hash based on current year/month/date so it rotates daily
    const dateHash = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const selectedIndex = Math.abs(dateHash) % DAILY_VERSES_POOL.length;
    const verseSelection = DAILY_VERSES_POOL[selectedIndex];
    setDailyVerse(verseSelection);

    // Prompt if not shown strictly today
    const lastShown = localStorage.getItem("rvr1960_last_daily_shown");
    if (lastShown !== dayString) {
      setShowDailyPopup(true);
      localStorage.setItem("rvr1960_last_daily_shown", dayString);
    }
  }, []);

  const downloadVerseImage = (verseObj: { bookName: string; chapter: number; number: number; text: string }) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. DRAW BACKGROUND GRADIENT
    let grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    if (exporterBgStyle === "sunset") {
      grad.addColorStop(0, "#a14b00");
      grad.addColorStop(1, "#270e00");
    } else if (exporterBgStyle === "gold") {
      grad.addColorStop(0, "#261d06");
      grad.addColorStop(1, "#040301");
    } else if (exporterBgStyle === "emerald") {
      grad.addColorStop(0, "#064e3b");
      grad.addColorStop(1, "#022c22");
    } else if (exporterBgStyle === "parchment") {
      grad.addColorStop(0, "#fbf9f3");
      grad.addColorStop(1, "#f2eedf");
    } else {
      grad.addColorStop(0, "#1c1917");
      grad.addColorStop(1, "#0c0a09");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    // 2. DRAW GOLD BORDER IF ENABLED
    if (exporterBorder) {
      ctx.strokeStyle = exporterBgStyle === "parchment" ? "#b25f00" : "#d9aa41";
      ctx.lineWidth = 14;
      ctx.strokeRect(55, 55, 970, 970);
      ctx.strokeStyle = exporterBgStyle === "parchment" ? "#ebdcb2" : "#926815";
      ctx.lineWidth = 4;
      ctx.strokeRect(70, 70, 940, 940);
    }

    // 3. HEADER
    ctx.fillStyle = exporterBgStyle === "parchment" ? "#78350f" : "#ffd066";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✉   S A N T A   B I B L I A   ✉", 540, 150);

    // 4. MAIN VERSE TYPOGRAPHY
    const text = `“ ${verseObj.text} ”`;
    ctx.fillStyle = exporterBgStyle === "parchment" ? "#1c1917" : "#ffe082";
    
    let computedFontSize = 44;
    if (text.length > 250) computedFontSize = 32;
    else if (text.length > 150) computedFontSize = 38;

    ctx.font = `italic ${computedFontSize}px Georgia, serif`;
    ctx.textAlign = exporterAlign;

    const maxTextWidth = 820;
    const words = text.split(" ");
    let line = "";
    const lines: string[] = [];

    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + " ";
      let metrics = ctx.measureText(testLine);
      if (metrics.width > maxTextWidth && n > 0) {
        lines.push(line);
        line = words[n] + " ";
      } else {
        line = testLine;
      }
    }
    lines.push(line);

    const totalTextHeight = lines.length * (computedFontSize * 1.55);
    let startY = 540 - (totalTextHeight / 2) + 20;

    let textX = 540;
    if (exporterAlign === "left") textX = 130;
    else if (exporterAlign === "right") textX = 950;

    for (let k = 0; k < lines.length; k++) {
      ctx.fillText(lines[k].trim(), textX, startY + (k * computedFontSize * 1.55));
    }

    // 5. CITA REFERENCE
    if (exporterShowRef) {
      const refString = `— ${verseObj.bookName} ${verseObj.chapter}:${verseObj.number}`;
      ctx.fillStyle = exporterBgStyle === "parchment" ? "#78350f" : "#ebd6a5";
      ctx.font = "bold 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(refString, 540, 910);
    }

    // 6. TRIGGER DOWNLOAD
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${verseObj.bookName}_${verseObj.chapter}_${verseObj.number}_rvr1960.png`;
    link.href = dataUrl;
    link.click();
  };

  // --- FIN DE NUEVAS HERRAMIENTAS ---

  const [bookmarksActiveSubTab, setBookmarksActiveSubTab] = useState<"favoritos" | "notas">("favoritos");

  // Section 1: Reading Screen States
  const [isAntiguo, setIsAntiguo] = useState<boolean>(true);
  const [selectedBookName, setSelectedBookName] = useState<string>("Génesis");
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [currentVerses, setCurrentVerses] = useState<Verse[]>([]);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isLoadingVerses, setIsLoadingVerses] = useState<boolean>(false);
  const [isLoadedFromAPI, setIsLoadedFromAPI] = useState<boolean>(false);
  const [isLoadedFromFallback, setIsLoadedFromFallback] = useState<boolean>(false);

  // Section 2: Search Screen States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [activeTheme, setActiveTheme] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Section 3: Games States
  const [activeGame, setActiveGame] = useState<"trivia" | "completar">("trivia");

  // Trivia states
  const [currentTriviaIndex, setCurrentTriviaIndex] = useState<number>(0);
  const [selectedTriviaOption, setSelectedTriviaOption] = useState<string | null>(null);
  const [isTriviaSubmitted, setIsTriviaSubmitted] = useState<boolean>(false);
  const [triviaScore, setTriviaScore] = useState<number>(0);
  const [triviaFinished, setTriviaFinished] = useState<boolean>(false);

  // WordFill states
  const [currentWordFillIndex, setCurrentWordFillIndex] = useState<number>(0);
  const [wordFillInput, setWordFillInput] = useState<string>("");
  const [isWordFillSubmitted, setIsWordFillSubmitted] = useState<boolean>(false);
  const [isWordFillCorrect, setIsWordFillCorrect] = useState<boolean>(false);
  const [wordFillScore, setWordFillScore] = useState<number>(0);
  const [showWordFillClue, setShowWordFillClue] = useState<boolean>(false);
  const [wordFillFinished, setWordFillFinished] = useState<boolean>(false);

  // Interactive reward and feedback states
  const [praiseText, setPraiseText] = useState<string>("");
  const [showPraisePopup, setShowPraisePopup] = useState<boolean>(false);
  const [showPerfectPopup, setShowPerfectPopup] = useState<boolean>(false);

  // Section 1.8: Search Suggestions and History States
  const [searchHasNoResults, setSearchHasNoResults] = useState<boolean>(false);
  const [triggerNoResultsShake, setTriggerNoResultsShake] = useState<boolean>(false);

  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("rvr1960_search_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [readingHistory, setReadingHistory] = useState<{ bookName: string; chapter: number; timestamp: number }[]>(() => {
    try {
      const saved = localStorage.getItem("rvr1960_reading_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isBook3DMode, setIsBook3DMode] = useState<boolean>(true);

  // Dynamic Suggestion Generator based on reading & searching context
  const getReadingSuggestions = () => {
    const suggestions = [];
    
    // 1. Next Chapter Continuation Suggestion
    if (readingHistory.length > 0) {
      const lastRead = readingHistory[0];
      const bookObj = [...ANTIGUO_TESTAMENTO, ...NUEVO_TESTAMENTO].find(b => b.name === lastRead.bookName);
      if (bookObj && lastRead.chapter < bookObj.chapters) {
        suggestions.push({
          type: "continuacion",
          title: "Sigue Adelante",
          description: `Siguiente capítulo de tu lectura reciente:`,
          bookName: lastRead.bookName,
          chapter: lastRead.chapter + 1,
          tag: "Siguiente",
          icon: "BookOpen"
        });
      }
    }

    // 2. Thematic Suggestions based on recent searches
    if (searchHistory.length > 0) {
       const lastQuery = searchHistory[0].toLowerCase();
       if (lastQuery.includes("fe") || lastQuery.includes("creer")) {
         suggestions.push({
           type: "tematico",
           title: "Consolida tu Fe",
           description: "Estudio clave sobre el poder y certeza de la fe:",
           bookName: "Hebreos",
           chapter: 11,
           tag: "Fe",
           icon: "Sparkles"
         });
       } else if (lastQuery.includes("paz") || lastQuery.includes("ansia") || lastQuery.includes("triste") || lastQuery.includes("miedo")) {
         suggestions.push({
           type: "tematico",
           title: "Paz en la Tormenta",
           description: "Estudio reconfortante sobre vencer toda preocupación:",
           bookName: "Filipenses",
           chapter: 4,
           tag: "Paz",
           icon: "Sparkles"
         });
       } else if (lastQuery.includes("oracion") || lastQuery.includes("orar")) {
         suggestions.push({
           type: "tematico",
           title: "Disciplina al Orar",
           description: "Instrucciones del sermón del monte sobre orar:",
           bookName: "Mateo",
           chapter: 6,
           tag: "Oración",
           icon: "Sparkles"
         });
       } else if (lastQuery.includes("amor") || lastQuery.includes("amar")) {
         suggestions.push({
           type: "tematico",
           title: "El Amor Verdadero",
           description: "El capítulo más famoso sobre la naturaleza del amor:",
           bookName: "1 Corintios",
           chapter: 13,
           tag: "Amor",
           icon: "Sparkles"
         });
       }
    }

    // 3. Fallbacks to ensure we always have 3 unique and beautiful suggestions
    const fallbacks = [
      {
        type: "sabiduria",
        title: "Sabiduría Práctica",
        description: "Confiar de todo corazón en el Señor y sus caminos:",
        bookName: "Proverbios",
        chapter: 3,
        tag: "Sabiduría",
        icon: "Award"
      },
      {
        type: "esencial",
        title: "El Gran Amor de Dios",
        description: "El pasaje más importante de la redención divina:",
        bookName: "Juan",
        chapter: 3,
        tag: "Salvación",
        icon: "Book"
      },
      {
        type: "paz",
        title: "Amparo bajo sus Alas",
        description: "Promesas extraordinarias de protección contra el temor:",
        bookName: "Salmos",
        chapter: 91,
        tag: "Amparo",
        icon: "Shield"
      }
    ];

    for (const item of fallbacks) {
      if (suggestions.length >= 3) break;
      if (!suggestions.some(s => s.bookName === item.bookName && s.chapter === item.chapter)) {
        suggestions.push(item);
      }
    }

    return suggestions;
  };

  // Section 1.5: Audio Text-to-Speech (Lectura en Voz Alta) States
  const [audioState, setAudioState] = useState<{
    isSpeaking: boolean;
    isPaused: boolean;
    activeVerseNumber: number | null;
  }>({
    isSpeaking: false,
    isPaused: false,
    activeVerseNumber: null
  });
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);

  const versesRef = useRef<Verse[]>([]);
  const activeVerseIndexRef = useRef<number>(-1);
  const isPlayingRef = useRef<boolean>(false);
  const playbackRateRef = useRef<number>(1.0);

  // Sync state helpers to avoid closure stale state
  useEffect(() => {
    versesRef.current = currentVerses;
  }, [currentVerses]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  // Clean-up synthesis on book, chapter, or tab change
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedBookName, selectedChapter, activeTab]);

  const speakVerse = (index: number) => {
    window.speechSynthesis.cancel();

    const verses = versesRef.current;
    if (index < 0 || index >= verses.length) {
      stopReading();
      return;
    }

    activeVerseIndexRef.current = index;
    const currentVerse = verses[index];

    setAudioState({
      isSpeaking: true,
      isPaused: false,
      activeVerseNumber: currentVerse.number
    });

    const utterance = new SpeechSynthesisUtterance(currentVerse.text);
    utterance.lang = "es-ES";
    utterance.rate = playbackRateRef.current;

    // Use a Spanish voice if possible
    const voices = window.speechSynthesis.getVoices();
    const spanishVoice = voices.find(v => v.lang.toLowerCase().includes("es")) || null;
    if (spanishVoice) {
      utterance.voice = spanishVoice;
    }

    utterance.onend = () => {
      if (isPlayingRef.current && activeVerseIndexRef.current === index) {
        speakVerse(index + 1);
      }
    };

    utterance.onerror = () => {
      if (isPlayingRef.current && activeVerseIndexRef.current === index) {
        setTimeout(() => {
          if (isPlayingRef.current && activeVerseIndexRef.current === index) {
            speakVerse(index + 1);
          }
        }, 100);
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const startReading = () => {
    if (currentVerses.length === 0) return;
    
    if (audioState.isPaused) {
      isPlayingRef.current = true;
      window.speechSynthesis.resume();
      const activeNum = activeVerseIndexRef.current >= 0 && activeVerseIndexRef.current < currentVerses.length
        ? currentVerses[activeVerseIndexRef.current].number
        : currentVerses[0].number;
      setAudioState(prev => ({
        ...prev,
        isSpeaking: true,
        isPaused: false,
        activeVerseNumber: activeNum
      }));
    } else {
      isPlayingRef.current = true;
      speakVerse(0);
    }
  };

  const pauseReading = () => {
    window.speechSynthesis.pause();
    setAudioState(prev => ({
      ...prev,
      isPaused: true
    }));
  };

  const stopReading = () => {
    isPlayingRef.current = false;
    activeVerseIndexRef.current = -1;
    window.speechSynthesis.cancel();
    setAudioState({
      isSpeaking: false,
      isPaused: false,
      activeVerseNumber: null
    });
  };

  // Effect to load verses when book/chapter changes
  useEffect(() => {
    let active = true;
    const loadVerses = async () => {
      setIsLoadingVerses(true);
      setIsLoadedFromAPI(false);
      setIsLoadedFromFallback(false);

      const allBooks = [...ANTIGUO_TESTAMENTO, ...NUEVO_TESTAMENTO];
      const bookIndex = allBooks.findIndex(b => b.name === selectedBookName);
      const bollsBookId = bookIndex !== -1 ? bookIndex + 1 : 1;

      try {
        const response = await fetch(`https://bolls.life/get-chapter/RV1960/${bollsBookId}/${selectedChapter}/`);
        if (!response.ok) throw new Error("Primary API failed");
        const data = await response.json();

        if (active && Array.isArray(data) && data.length > 0) {
          const parsed: Verse[] = data.map((item: any) => ({
            number: item.verse,
            text: item.text
          }));
          setCurrentVerses(parsed);
          setIsLoadedFromAPI(true);
          setIsLoadingVerses(false);
          return;
        }
      } catch (err) {
        console.warn("Bolls Life API failed, attempting GitHub backup...", err);
      }

      // Secondary Backup: Try to fetch from gcanas/reina-valera-1960 raw github json if available
      try {
        const normalizedBook = selectedBookName
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/\s+/g, "_");

        const response = await fetch(`https://raw.githubusercontent.com/gcanas/reina-valera-1960/master/json/${normalizedBook}/${selectedChapter}.json`);
        if (response.ok) {
          const data = await response.json();
          if (active && data) {
            let parsed: Verse[] = [];
            if (Array.isArray(data)) {
              parsed = data.map((item: any, idx: number) => {
                if (typeof item === "string") {
                  return { number: idx + 1, text: item };
                } else {
                  return { number: item.verse || item.number || idx + 1, text: item.text || String(item) };
                }
              });
            } else if (typeof data === "object") {
              parsed = Object.entries(data).map(([key, val]) => ({
                number: parseInt(key) || 1,
                text: String(val)
              })).sort((a, b) => a.number - b.number);
            }
            if (parsed.length > 0) {
              setCurrentVerses(parsed);
              setIsLoadedFromAPI(true);
              setIsLoadingVerses(false);
              return;
            }
          }
        }
      } catch (err) {
        console.warn("Backup repository source failed, falling back to local generated text...", err);
      }

      if (active) {
        const fallback = getGeneratedVerses(selectedBookName, selectedChapter);
        setCurrentVerses(fallback);
        setIsLoadedFromFallback(true);
        setIsLoadingVerses(false);
      }
    };

    loadVerses();
    return () => {
      active = false;
    };
  }, [selectedBookName, selectedChapter]);

  // Effect to track reading history when book/chapter changes
  useEffect(() => {
    if (!selectedBookName) return;
    setReadingHistory(prev => {
      // Avoid duplicate consecutive visits
      if (prev.length > 0 && prev[0].bookName === selectedBookName && prev[0].chapter === selectedChapter) {
        return prev;
      }
      const updated = [
        { bookName: selectedBookName, chapter: selectedChapter, timestamp: Date.now() },
        ...prev.filter(h => !(h.bookName === selectedBookName && h.chapter === selectedChapter))
      ].slice(0, 10);
      localStorage.setItem("rvr1960_reading_history", JSON.stringify(updated));
      return updated;
    });
  }, [selectedBookName, selectedChapter]);

  // Effect for dark/light class in HTML/Body context
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // Determine current books list based on selected testament
  const currentBooksList = isAntiguo ? ANTIGUO_TESTAMENTO : NUEVO_TESTAMENTO;

  // Handle testament switch
  const handleTestamentChange = (antiguo: boolean) => {
    setIsAntiguo(antiguo);
    const firstBook = antiguo ? ANTIGUO_TESTAMENTO[0] : NUEVO_TESTAMENTO[0];
    setSelectedBookName(firstBook.name);
    setSelectedChapter(1);
  };

  // Handle Book switch
  const handleBookChange = (bookName: string) => {
    setSelectedBookName(bookName);
    setSelectedChapter(1);
  };

  // Font adjustments
  const increaseFontSize = () => {
    if (fontSize < 32) setFontSize(prev => prev + 2);
  };

  const decreaseFontSize = () => {
    if (fontSize > 12) setFontSize(prev => prev - 2);
  };

  // Copy verse utilities
  const handleCopyVerse = (book: string, chapter: number, verseNum: number, text: string) => {
    const format = `${book} ${chapter}:${verseNum} (RVR1960) - "${text}"`;
    navigator.clipboard.writeText(format);
    setCopyFeedback(`${book} ${chapter}:${verseNum}`);
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  // Copy theme/search verse
  const handleCopyThemeVerse = (ref: string, text: string) => {
    const format = `${ref} (RVR1960) - "${text}"`;
    navigator.clipboard.writeText(format);
    setCopyFeedback(ref);
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  // Teleport to Reading interface
  const jumpToVerse = (bookName: string, chapterNum: number) => {
    // Find if book is ancient or new
    const isOld = ANTIGUO_TESTAMENTO.some(b => b.name === bookName);
    setIsAntiguo(isOld);
    setSelectedBookName(bookName);
    setSelectedChapter(chapterNum);
    setActiveTab("lectura");
    // Scroll window to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Search Action
  const handleSearchSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const queryTrimmed = searchQuery.trim();
    if (!queryTrimmed) return;
    setActiveTheme(null);
    const results = searchOfflineBible(queryTrimmed);
    setSearchResults(results);
    setHasSearched(true);

    if (results.length === 0) {
      setSearchHasNoResults(true);
      setTriggerNoResultsShake(true);
      setTimeout(() => {
        setTriggerNoResultsShake(false);
      }, 500);
    } else {
      setSearchHasNoResults(false);
    }

    // Save to search history
    setSearchHistory(prev => {
      const filtered = prev.filter(q => q.toLowerCase() !== queryTrimmed.toLowerCase());
      const updated = [queryTrimmed, ...filtered].slice(0, 10);
      localStorage.setItem("rvr1960_search_history", JSON.stringify(updated));
      return updated;
    });
  };

  // Search by predefined theme button
  const handleThemeClick = (themeKey: string) => {
    setActiveTheme(themeKey);
    setSearchQuery("");
    setHasSearched(false);
    setSearchHasNoResults(false);
  };

  // TRIVIA GAME LOGIC
  const handleSelectTriviaOption = (option: string) => {
    if (isTriviaSubmitted) return;
    setSelectedTriviaOption(option);
  };

  const triggerThreeConfettiBursts = () => {
    // 1st burst (left side)
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6, x: 0.25 },
      colors: ["#FFD700", "#FFE57F", "#FFC107", "#4CAF50", "#00BCD4", "#E91E63"]
    });
    // 2nd burst (right side) after 300ms
    setTimeout(() => {
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6, x: 0.75 },
        colors: ["#FFD700", "#FFE57F", "#FFC107", "#00E676", "#2979FF", "#FF3D00"]
      });
    }, 300);
    // 3rd burst (center top-down) after 600ms
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.45, x: 0.5 },
        colors: ["#FFD700", "#FFF9C4", "#FFD54F", "#03A9F4", "#8E24AA", "#FF1744"]
      });
    }, 600);
  };

  const submitTriviaAnswer = () => {
    if (!selectedTriviaOption || isTriviaSubmitted) return;
    setIsTriviaSubmitted(true);
    const currentQuestion = TRIVIA_QUESTIONS[currentTriviaIndex];
    if (selectedTriviaOption === currentQuestion.answer) {
      setTriviaScore(prev => prev + 1);
      const praises = ["¡BIEN!", "¡MUY BIEN!", "¡CORRECTO!"];
      setPraiseText(praises[Math.floor(Math.random() * praises.length)]);
      setShowPraisePopup(true);
    }
  };

  const nextTriviaQuestion = () => {
    setSelectedTriviaOption(null);
    setIsTriviaSubmitted(false);
    if (currentTriviaIndex < TRIVIA_QUESTIONS.length - 1) {
      setCurrentTriviaIndex(prev => prev + 1);
    } else {
      setTriviaFinished(true);
      // Wait briefly for completion mount before firing perfect celebration
      if (triviaScore === TRIVIA_QUESTIONS.length) {
        setTimeout(() => {
          setShowPerfectPopup(true);
          triggerThreeConfettiBursts();
        }, 500);
      }
    }
  };

  const restartTrivia = () => {
    setCurrentTriviaIndex(0);
    setSelectedTriviaOption(null);
    setIsTriviaSubmitted(false);
    setTriviaScore(0);
    setTriviaFinished(false);
  };

  // WORDFILL GAME LOGIC
  const handleWordFillSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!wordFillInput.trim() || isWordFillSubmitted) return;

    const currentQuestion = WORDFILL_QUESTIONS[currentWordFillIndex];
    const userAns = wordFillInput.toLowerCase().trim()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // replace accented letters
    const correctAns = currentQuestion.missingWord.toLowerCase().trim()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const isCorrect = userAns === correctAns;
    setIsWordFillCorrect(isCorrect);
    setIsWordFillSubmitted(true);
    if (isCorrect) {
      setWordFillScore(prev => prev + 1);
      const praises = ["¡BIEN!", "¡MUY BIEN!", "¡CORRECTO!"];
      setPraiseText(praises[Math.floor(Math.random() * praises.length)]);
      setShowPraisePopup(true);
    }
  };

  const nextWordFill = () => {
    setWordFillInput("");
    setIsWordFillSubmitted(false);
    setShowWordFillClue(false);
    if (currentWordFillIndex < WORDFILL_QUESTIONS.length - 1) {
      setCurrentWordFillIndex(prev => prev + 1);
    } else {
      setWordFillFinished(true);
      if (wordFillScore === WORDFILL_QUESTIONS.length) {
        setTimeout(() => {
          setShowPerfectPopup(true);
          triggerThreeConfettiBursts();
        }, 500);
      }
    }
  };

  const restartWordFill = () => {
    setCurrentWordFillIndex(0);
    setWordFillInput("");
    setIsWordFillSubmitted(false);
    setWordFillScore(0);
    setShowWordFillClue(false);
    setWordFillFinished(false);
  };

  return (
    <div
      id="bible_app_container"
      className={`min-h-screen font-sans transition-colors duration-300 ${
        darkMode ? "bg-dark-bg text-stone-100" : "bg-[#fcfaf5] text-stone-900"
      }`}
    >
      {/* HEADER BAR */}
      <header
        id="app_header"
        className={`sticky top-0 z-50 backdrop-blur-md border-b transition-all duration-300 ${
          darkMode
            ? "bg-dark-panel/90 border-dark-border shadow-[0_4px_30px_rgba(0,0,0,0.8)]"
            : "bg-[#fcfaf5]/90 border-[#ebdcb2]/60 shadow-md shadow-stone-200/50"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo Title */}
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl transition-all ${
              darkMode ? "bg-gold-dark text-gold-light border border-gold-light/30 shadow-[0_0_15px_rgba(255,224,130,0.15)]" : "bg-amber-100 text-amber-950 border border-amber-250"
            }`}>
              <BookOpen className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className={`font-display text-2xl font-bold tracking-widest ${
                darkMode ? "text-gold-light text-shadow-gold" : "text-amber-950"
              }`}>
                REINA VALERA 1960
              </h1>
              <p className={`text-[10px] uppercase font-mono tracking-widest ${
                darkMode ? "text-stone-400" : "text-stone-500"
              }`}>
                Santa Biblia Sagrada • Offline Immersive Mode
              </p>
            </div>
          </div>

          {/* Quick Info & Mode Toggle */}
          <div className="flex items-center gap-4 flex-wrap justify-center">
            {/* Global navigation tabs */}
            <nav className={`flex p-1 rounded-xl gap-1 border transition-all ${
              darkMode ? "bg-dark-sidebar border-dark-border" : "bg-stone-100 border-amber-100/80"
            }`}>
              <button
                id="tab_lectura"
                onClick={() => setActiveTab("lectura")}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all transform cursor-pointer ${
                  activeTab === "lectura"
                    ? darkMode
                      ? "bg-gold-dark text-gold-light border border-gold-light/30 shadow-[0_0_10px_rgba(255,224,130,0.1)] font-semibold"
                      : "bg-white text-amber-900 border border-amber-200 shadow-xs font-semibold"
                    : darkMode
                    ? "text-stone-400 hover:text-gold-light hover:bg-[#161616]"
                    : "text-stone-600 hover:text-amber-950 hover:bg-[#f3edd9]/40"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Lectura
              </button>
              <button
                id="tab_busqueda"
                onClick={() => setActiveTab("busqueda")}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all transform cursor-pointer ${
                  activeTab === "busqueda"
                    ? darkMode
                      ? "bg-gold-dark text-gold-light border border-gold-light/30 shadow-[0_0_10px_rgba(255,224,130,0.1)] font-semibold"
                      : "bg-white text-amber-900 border border-amber-200 shadow-xs font-semibold"
                    : darkMode
                    ? "text-stone-400 hover:text-gold-light hover:bg-[#161616]"
                    : "text-stone-600 hover:text-amber-950 hover:bg-[#f3edd9]/40"
                }`}
              >
                <Search className="w-4 h-4" />
                Búsqueda
              </button>
              <button
                id="tab_juegos"
                onClick={() => setActiveTab("juegos")}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all transform cursor-pointer ${
                  activeTab === "juegos"
                    ? darkMode
                      ? "bg-gold-dark text-gold-light border border-gold-light/30 shadow-[0_0_10px_rgba(255,224,130,0.1)] font-semibold"
                      : "bg-white text-amber-900 border border-amber-200 shadow-xs font-semibold"
                    : darkMode
                    ? "text-stone-400 hover:text-gold-light hover:bg-[#161616]"
                    : "text-stone-600 hover:text-amber-950 hover:bg-[#f3edd9]/40"
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                Juegos
              </button>
              <button
                id="tab_marcadores"
                onClick={() => setActiveTab("marcadores")}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all transform cursor-pointer ${
                  activeTab === "marcadores"
                    ? darkMode
                      ? "bg-gold-dark text-gold-light border border-gold-light/30 shadow-[0_0_10px_rgba(255,224,130,0.1)] font-semibold"
                      : "bg-white text-amber-900 border border-amber-200 shadow-xs font-semibold"
                    : darkMode
                    ? "text-stone-400 hover:text-gold-light hover:bg-[#161616]"
                    : "text-stone-600 hover:text-amber-950 hover:bg-[#f3edd9]/40"
                }`}
              >
                <Bookmark className="w-4 h-4" />
                Marcadores
              </button>
            </nav>

            {/* Dark Mode Switcher Toggle */}
            <button
              id="dark_mode_toggle"
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2.5 rounded-xl transition-all border cursor-pointer ${
                darkMode
                  ? "bg-dark-sidebar border-dark-border text-gold-light hover:bg-dark-panel hover:border-gold-light/30"
                  : "bg-[#fcfaf5] border-amber-200/60 text-stone-800 hover:bg-stone-100"
              }`}
              title="Cambiar Modo Lumínico"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* CORE FRAME LAYOUT */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {/* 1. READING SCREEN (PANTALLA DE LECTURA) */}
          {activeTab === "lectura" && (
            <motion.section
              key="lectura_screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* SELECT CONTROLLER PANEL */}
              <div
                id="menu_selector_panel"
                className={`p-5 rounded-2xl border transition-all ${
                  darkMode
                    ? "bg-dark-panel border-dark-border shadow-xl shadow-black/40"
                    : "bg-white border-[#ebdcb2]/60 shadow-sm"
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Testament selection switch buttons */}
                  <div className={`md:col-span-4 flex rounded-xl p-1 border transition-all ${
                    darkMode ? "bg-dark-bg border-dark-border" : "bg-stone-100 border-amber-100/50"
                  }`}>
                    <button
                      id="testament_antiguo"
                      onClick={() => handleTestamentChange(true)}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        isAntiguo
                          ? darkMode
                            ? "bg-gold-dark text-gold-light border border-gold-light/20 shadow-sm"
                            : "bg-white text-amber-900 border border-amber-250 shadow-xs"
                          : darkMode
                          ? "text-stone-400 hover:text-gold-light hover:bg-[#151515]"
                          : "text-stone-500 hover:text-amber-900"
                      }`}
                    >
                      Antiguo Testamento
                    </button>
                    <button
                      id="testament_nuevo"
                      onClick={() => handleTestamentChange(false)}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        !isAntiguo
                          ? darkMode
                            ? "bg-gold-dark text-gold-light border border-gold-light/20 shadow-sm"
                            : "bg-white text-amber-900 border border-amber-250 shadow-xs"
                          : darkMode
                          ? "text-stone-400 hover:text-gold-light hover:bg-[#151515]"
                          : "text-stone-500 hover:text-amber-900"
                      }`}
                    >
                      Nuevo Testamento
                    </button>
                  </div>

                  {/* Book select dropdown */}
                  <div className="md:col-span-4 flex flex-col">
                    <label className={`text-[10px] uppercase tracking-widest font-mono font-bold mb-1 ml-1 ${
                      darkMode ? "text-gold-light/50" : "text-amber-950/60"
                    }`}>
                      Libro de la Biblia
                    </label>
                    <select
                      id="book_select"
                      value={selectedBookName}
                      onChange={(e) => handleBookChange(e.target.value)}
                      className={`w-full p-2.5 text-sm font-medium rounded-xl border transition-all cursor-pointer focus:ring-1 focus:ring-gold-light focus:outline-none ${
                        darkMode
                          ? "bg-dark-bg border-dark-border text-stone-200"
                          : "bg-[#fcfaf5] border-amber-200 text-stone-800"
                      }`}
                    >
                      {currentBooksList.map((book) => (
                        <option key={book.name} value={book.name}>
                          {book.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Chapter Select Dropdown */}
                  <div className="md:col-span-2 flex flex-col">
                    <label className={`text-[10px] uppercase tracking-widest font-mono font-bold mb-1 ml-1 ${
                      darkMode ? "text-gold-light/50" : "text-amber-950/60"
                    }`}>
                      Capítulo
                    </label>
                    <select
                      id="chapter_select"
                      value={selectedChapter}
                      onChange={(e) => setSelectedChapter(parseInt(e.target.value))}
                      className={`w-full p-2.5 text-sm font-medium rounded-xl border transition-all cursor-pointer focus:ring-1 focus:ring-gold-light focus:outline-none ${
                        darkMode
                          ? "bg-dark-bg border-dark-border text-stone-200"
                          : "bg-[#fcfaf5] border-amber-200 text-stone-800"
                      }`}
                    >
                      {Array.from(
                        {
                          length:
                            currentBooksList.find((b) => b.name === selectedBookName)?.chapters || 1
                        },
                        (_, i) => i + 1
                      ).map((c) => (
                        <option key={c} value={c}>
                          Capítulo {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* FontSize adjustments zoom and fast controls */}
                  <div className="md:col-span-2 flex flex-col">
                    <label className={`text-[10px] uppercase tracking-widest font-mono font-bold mb-1 ml-1 text-center sm:text-left ${
                      darkMode ? "text-gold-light/50" : "text-amber-950/60"
                    }`}>
                      Tamaño Letra
                    </label>
                    <div className={`flex items-center justify-center gap-1 rounded-xl p-1 border transition-all ${
                      darkMode ? "bg-dark-bg border-dark-border" : "bg-stone-100 border-amber-100"
                    }`}>
                      <button
                        id="font_decrease"
                        onClick={decreaseFontSize}
                        className={`p-1 px-3.5 hover:bg-gold-dark hover:text-gold-light rounded-md transition-all cursor-pointer text-stone-600 dark:text-stone-300`}
                        title="Achicar Letra"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-mono font-bold w-12 text-center text-stone-600 dark:text-stone-300">
                        {Math.round((fontSize / 18) * 100)}%
                      </span>
                      <button
                        id="font_increase"
                        onClick={increaseFontSize}
                        className={`p-1 px-3.5 hover:bg-gold-dark hover:text-gold-light rounded-md transition-all cursor-pointer text-stone-600 dark:text-stone-300`}
                        title="Agrandar Letra"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* READING PROGRESS & UTILITIES BAR */}
              <div
                id="reading_progress_bar_panel"
                className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row items-center justify-between gap-5 ${
                  darkMode
                    ? "bg-dark-panel border-dark-border shadow-md"
                    : "bg-white border-[#ebdcb2]/60 shadow-xs"
                }`}
              >
                {/* Checkbox chapter as read */}
                <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
                  <button
                    onClick={() => toggleChapterRead(selectedBookName, selectedChapter)}
                    className={`flex items-center gap-2.5 px-4.5 py-2.5 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer w-full md:w-auto justify-center ${
                      isChapterRead(selectedBookName, selectedChapter)
                        ? "bg-emerald-950/30 border-emerald-500/50 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.08)]"
                        : darkMode
                        ? "bg-dark-bg border-dark-border text-stone-300 hover:bg-[#1a1a1a]"
                        : "bg-stone-50 border-stone-200 text-stone-750 hover:bg-stone-100"
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 ${isChapterRead(selectedBookName, selectedChapter) ? "text-emerald-400 fill-emerald-500/10 animate-bounce" : ""}`} />
                    <span>
                      {isChapterRead(selectedBookName, selectedChapter)
                        ? "Capítulo Completado"
                        : "Marcar como Leído"}
                    </span>
                  </button>
                  
                  {/* Daily verse trigger button */}
                  <button
                    onClick={() => setShowDailyPopup(true)}
                    className={`flex items-center gap-2 px-4.5 py-2.5 rounded-xl border font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer w-full md:w-auto justify-center ${
                      darkMode
                        ? "bg-gold-dark border-gold-light/25 text-gold-light hover:bg-gold-dark/20"
                        : "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100/50"
                    }`}
                    title="Ver versículo inspiracional diario"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                    <span>Inspiración Diaria</span>
                  </button>
                </div>

                {/* Progress Indicators */}
                <div className="w-full md:flex-1 max-w-md space-y-1.5 self-stretch flex flex-col justify-center">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono font-bold tracking-wide text-stone-500 dark:text-stone-400 uppercase">
                      Progreso de Lectura General:
                    </span>
                    <span className="font-mono font-bold text-amber-600 dark:text-gold-light">
                      {getReadingProgressStats().readOverall} / {getReadingProgressStats().totalB} capts ({getReadingProgressStats().percentOverall.toFixed(1)}%)
                    </span>
                  </div>
                  {/* Progress bar container */}
                  <div className="w-full h-2.5 bg-stone-100 dark:bg-dark-bg rounded-full overflow-hidden border border-stone-200/50 dark:border-dark-border/40">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-750 dark:from-gold-dark dark:to-gold-light transition-all duration-500"
                      style={{ width: `${getReadingProgressStats().percentOverall}%` }}
                    />
                  </div>
                  {/* Sub breakdown of progress */}
                  <div className="flex justify-between text-[11px] text-stone-500 dark:text-stone-400 font-mono">
                    <span>A.T: {getReadingProgressStats().percentAT.toFixed(1)}% ({getReadingProgressStats().readAT}/{getReadingProgressStats().totalAT})</span>
                    <span>N.T: {getReadingProgressStats().percentNT.toFixed(1)}% ({getReadingProgressStats().readNT}/{getReadingProgressStats().totalNT})</span>
                  </div>
                </div>
              </div>

              {/* BIBLE CHAPTER VIEWPORTS LABEL WITH STYLE SELECTOR */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-stone-200/40 dark:border-dark-border/40">
                <span className={`text-[10px] uppercase tracking-widest font-mono font-bold ${
                  darkMode ? "text-gold-light/40" : "text-amber-950/40"
                }`}>
                  VISTA DE LAS ESCRITURAS
                </span>
                
                {/* Style Toggle Switcher */}
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold tracking-wider ${darkMode ? "text-stone-400" : "text-amber-800"}`}>
                    ESTILO VISUAL:
                  </span>
                  <div className="inline-flex rounded-xl p-0.5 border bg-stone-100 dark:bg-dark-panel border-stone-200 dark:border-dark-border shadow-xs">
                    <button
                      onClick={() => setIsBook3DMode(false)}
                      className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                        !isBook3DMode
                          ? "bg-amber-600 dark:bg-gold-dark text-white dark:text-gold-light shadow-xs"
                          : "text-stone-500 dark:text-stone-450 hover:text-stone-850 dark:hover:text-stone-200"
                      }`}
                    >
                      Moderno
                    </button>
                    <button
                      onClick={() => setIsBook3DMode(true)}
                      className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                        isBook3DMode
                          ? "bg-amber-600 dark:bg-gold-dark text-white dark:text-gold-light shadow-xs"
                          : "text-stone-500 dark:text-stone-450 hover:text-stone-850 dark:hover:text-stone-200"
                      }`}
                    >
                      📖 Libro 3D Antique
                    </button>
                  </div>
                </div>
              </div>

              {/* BIBLE CHAPTER VIEWPORTS - ANTIQUE 3D BOOK & STANDARD MODULAR */}
              <div
                id="antique_3d_book_wrapper"
                className={isBook3DMode ? `relative mx-auto w-full max-w-4xl p-1 pb-4 sm:pb-8 bg-amber-950 rounded-[2.5rem] shadow-[0_25px_60px_rgba(0,0,0,0.85),inset_0_4px_15px_rgba(255,255,255,0.12)] border border-amber-900/40` : ""}
              >
                {isBook3DMode && (
                  /* Stacked page edges layer at bottom/sides for physical 3D tome look */
                  <>
                    <div className="absolute inset-x-4 -bottom-1 h-3 bg-stone-200/90 dark:bg-stone-800 rounded-b-2xl border-b border-l border-r border-stone-300 dark:border-stone-900 shadow-sm transition-all pointer-events-none select-none z-1 overflow-hidden" />
                    <div className="absolute inset-x-8 -bottom-2 h-2.5 bg-stone-300 dark:bg-stone-900 rounded-b-xl border-b border-l border-r border-stone-400 dark:border-stone-950 shadow-md transition-all pointer-events-none select-none z-0 overflow-hidden" />
                    <div className="absolute right-2 top-8 bottom-8 w-1.5 bg-stone-200/80 dark:bg-stone-800 rounded-r-lg border-r border-stone-300 dark:border-stone-900 transition-all pointer-events-none select-none z-1" />
                    <div className="absolute left-2 top-8 bottom-8 w-1.5 bg-stone-200/80 dark:bg-stone-800 rounded-l-lg border-l border-stone-300 dark:border-stone-900 transition-all pointer-events-none select-none z-1" />
                  </>
                )}

                <div
                  id="bible_reading_container"
                  className={isBook3DMode ? `relative p-5 sm:p-12 h-full z-10 bg-[#FAF6E9] dark:bg-[#120F0A] text-stone-900 dark:text-stone-100 rounded-[2.25rem] shadow-[inset_0_0_50px_rgba(80,50,20,0.18)] dark:shadow-[inset_0_0_60px_rgba(0,0,0,0.95)] border border-amber-900/35 leading-relaxed overflow-hidden` : `p-6 sm:p-10 rounded-3xl border transition-all leading-relaxed ${
                    darkMode
                      ? "bg-dark-content border-dark-border shadow-[0_4px_35px_rgba(0,0,0,0.9)]"
                      : "bg-white border-[#ebdcb2]/60 shadow-sm"
                  }`}
                >
                  {isBook3DMode && (
                    <>
                      {/* Ribbon bookmark overlay */}
                      <div className="absolute top-0 left-[51%] w-3 h-28 bg-red-700/80 dark:bg-red-800/80 rounded-b-md shadow-md animate-pulse z-25 pointer-events-none" />
                      <div className="absolute top-0 left-[51.1%] w-0.5 h-28 bg-red-800/90 dark:bg-red-950/90 pointer-events-none z-26" />
                      
                      {/* 3D spines shadow split Down Center */}
                      <div className="absolute top-0 bottom-0 left-1/2 w-10 -ml-5 bg-gradient-to-r from-black/[0.005] via-black/[0.07] to-transparent dark:via-black/[0.3] pointer-events-none select-none z-20" />
                      <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#ebdcb2]/40 dark:bg-[#1c120a]/40 pointer-events-none select-none z-21" />
                    </>
                  )}

                  {/* Header indicators */}
                  <div className={`border-b pb-5 mb-8 flex justify-between items-end ${
                    darkMode ? "border-dark-border/40" : "border-amber-200/40"
                  }`}>
                    <div>
                      <span className={`text-[10px] sm:text-xs uppercase font-mono tracking-widest font-bold flex items-center gap-1.5 ${
                        darkMode ? "text-gold-light/60" : "text-amber-850"
                      }`}>
                        {isBook3DMode && "📖 CODICE SAGRADO DEL SIGLO IV // "}
                        {isAntiguo ? "Antiguo Testamento — RVR 1960" : "Nuevo Testamento — RVR 1960"}
                      </span>
                      <h2 className={`font-display text-3xl sm:text-4xl font-bold mt-1.5 tracking-wider ${
                        darkMode 
                          ? "text-gold-light text-shadow-gold" 
                          : isBook3DMode 
                          ? "text-amber-950 font-serif" 
                          : "text-amber-950"
                      }`}>
                        {selectedBookName} {selectedChapter}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {isLoadingVerses && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300 animate-pulse border border-amber-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                            Conectando con Servidor Sagrado...
                          </span>
                        )}
                        {isLoadedFromAPI && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-green-500/10 text-green-700 dark:bg-green-500/20 dark:text-green-400 border border-green-500/20">
                            <Check className="w-3.5 h-3.5" />
                            Texto Completo Oficial RVR1960 (Palabras de Vida)
                          </span>
                        )}
                        {isLoadedFromFallback && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-stone-500/10 text-stone-600 dark:text-stone-400 border border-stone-500/25">
                            <Info className="w-3.5 h-3.5" />
                            Modo Local (Autogeneración Offline)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Indicators for quick stats */}
                    <div className="text-right hidden sm:block">
                      <span className={`text-[10px] font-mono tracking-wider uppercase ${darkMode ? "text-stone-500" : "text-stone-400"}`}>
                        {isBook3DMode ? "REINO DE FE 3D LEATHER CODEX" : "OFFLINE SACRED DATABASE"}
                      </span>
                    </div>
                  </div>

                  {/* INTERACTIVE AUDIO PLAYER FOR BIBLE SPEECH READING */}
                  <div
                    id="chapter_audio_player"
                    className={`mb-8 p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      audioState.isSpeaking
                        ? darkMode
                          ? "bg-gold-dark/10 border-gold-light/30 shadow-[0_0_15px_rgba(255,224,130,0.08)]"
                          : "bg-amber-50/50 border-amber-200 shadow-sm"
                        : darkMode
                        ? "bg-dark-panel/40 border-dark-border"
                        : "bg-[#faf8f3] border-amber-100"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl shrink-0 ${
                        audioState.isSpeaking
                          ? darkMode
                            ? "bg-gold-dark text-gold-light"
                            : "bg-[#fdfbf6] text-amber-950 border border-amber-250 shadow-xs"
                          : "text-stone-500 dark:text-gold-light/50"
                      }`}>
                        <Volume2 className={`w-5 h-5 ${audioState.isSpeaking && !audioState.isPaused ? "animate-bounce" : ""}`} />
                      </div>
                      <div>
                        <h4 className={`text-xs font-mono font-bold tracking-wider uppercase ${
                          darkMode ? "text-gold-light" : "text-amber-950"
                        }`}>
                          Lectura de las Escrituras en Voz
                        </h4>
                        {audioState.isSpeaking ? (
                          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 flex items-center gap-1.5 font-serif italic">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                            {audioState.isPaused ? (
                              <span>Pausado en el versículo {audioState.activeVerseNumber}</span>
                            ) : (
                              <span>Leyendo el versículo {audioState.activeVerseNumber} de {currentVerses.length}</span>
                            )}
                          </p>
                        ) : (
                          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 font-serif">
                            Escucha el capítulo completo narrado con voz sintetizada.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Speed Controls */}
                      <div className="flex items-center gap-1.5 border-r border-[#ebdcb2]/40 dark:border-dark-border pr-3">
                        <span className="text-[10px] font-mono font-bold uppercase text-stone-500 dark:text-gold-light/40">
                          Velocidad:
                        </span>
                        <select
                          id="audio_playback_rate"
                          value={playbackRate}
                          onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                          disabled={audioState.isSpeaking && !audioState.isPaused}
                          className={`p-1.5 text-xs font-mono font-bold rounded-lg border transition-all cursor-pointer focus:outline-none ${
                            darkMode
                              ? "bg-dark-bg border-dark-border text-gold-light"
                              : "bg-white border-amber-200 text-stone-800"
                          }`}
                        >
                          <option value="0.8">0.8x</option>
                          <option value="1.0">1.0x (Norm)</option>
                          <option value="1.2">1.2x</option>
                          <option value="1.5">1.5x</option>
                        </select>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2">
                        {audioState.isSpeaking ? (
                          <>
                            {/* Pause/Play Toggle Button */}
                            <button
                              id="audio_play_pause"
                              onClick={audioState.isPaused ? startReading : pauseReading}
                              className={`p-2.5 px-4 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer border ${
                                darkMode
                                  ? "bg-dark-content border-gold-light/30 text-gold-light hover:bg-[#151515]"
                                  : "bg-white border-amber-200 text-stone-800 hover:bg-[#fafaf5]"
                              }`}
                            >
                              {audioState.isPaused ? (
                                <>
                                  <Play className="w-3.5 h-3.5 fill-gold-light/30" />
                                  <span>Reanudar</span>
                                </>
                              ) : (
                                <>
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Pausar</span>
                                </>
                              )}
                            </button>

                            {/* Stop Button */}
                            <button
                              id="audio_stop"
                              onClick={stopReading}
                              className={`p-2.5 px-4 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer border ${
                                darkMode
                                  ? "bg-red-950/20 border-red-900/40 text-red-400 hover:bg-red-950/40"
                                  : "bg-red-50 border-red-200 text-red-900 hover:bg-red-100"
                              }`}
                            >
                              <Square className="w-3.5 h-3.5" />
                              <span>Detener</span>
                            </button>
                          </>
                        ) : (
                          /* Initiate Speech button */
                          <button
                            id="audio_start_reading"
                            onClick={startReading}
                            className={`p-2.5 px-5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer border ${
                              darkMode
                                ? "bg-gold-dark border-gold-light/40 text-gold-light hover:bg-[#1a1409]"
                                : "bg-amber-600 border-amber-700 text-white hover:bg-amber-700 shadow-md shadow-amber-600/10"
                            }`}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Reproducir en voz</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Verses representation */}
                  <div className="space-y-6">
                    {currentVerses.map((v) => (
                      <div
                        key={v.number}
                        className={`group flex gap-4 transition-all p-3 rounded-2xl border ${
                          audioState.activeVerseNumber === v.number
                            ? darkMode
                              ? "bg-gold-dark/20 border-gold-light/40 shadow-[0_0_15px_rgba(255,224,130,0.15)] ring-1 ring-gold-light/30"
                              : "bg-amber-100 border-amber-300 shadow-sm ring-1 ring-amber-400"
                            : darkMode
                            ? "hover:bg-gold-dark/15 hover:border-gold-light/10 hover:shadow-[0_2px_15px_rgba(0,0,0,0.4)] border-transparent"
                            : "hover:bg-amber-50/40 hover:border-amber-100/60 border-transparent"
                        }`}
                      >
                        {/* Verse Number side label */}
                        <span className={`font-mono text-sm font-bold pt-1 select-none shrink-0 ${
                          audioState.activeVerseNumber === v.number
                            ? "text-rose-500 dark:text-gold-light scale-110"
                            : darkMode
                            ? "text-gold-light/95"
                            : "text-amber-700"
                        }`}>
                          {v.number}
                        </span>

                        {/* Verse content body & notes column */}
                        <div className="flex-1 flex flex-col">
                          <p
                            className="font-serif select-text tracking-wide transition-colors"
                            style={{
                              fontSize: `${fontSize}px`,
                              lineHeight: "1.8",
                              color: audioState.activeVerseNumber === v.number
                                ? darkMode
                                  ? "#FFFFFF"
                                  : "#1d1916"
                                : darkMode
                                ? "#FFE082"
                                : "#1c1917" // Obligatory yellow/hashtag text for dark mode
                            }}
                          >
                            {isBook3DMode && v.number === 1 ? (
                              <>
                                <span className="float-left text-4xl sm:text-5xl font-serif font-extrabold pr-2.5 pt-1.5 leading-none text-amber-700 dark:text-gold-light select-none drop-shadow-[1.5px_2px_1.5px_rgba(0,0,0,0.18)]">
                                  {v.text.charAt(0)}
                                </span>
                                {v.text.slice(1)}
                              </>
                            ) : (
                              v.text
                            )}
                          </p>

                          {/* Inline saved note bubble */}
                          {verseNotes[getNoteKey(selectedBookName, selectedChapter, v.number)] && (
                            <div className={`mt-2 p-3 rounded-xl border text-xs leading-relaxed transition-all ${
                              darkMode
                                ? "bg-amber-950/15 border-gold-light/25 text-stone-300"
                                : "bg-[#fffefb] border-amber-250/50 text-stone-850 shadow-xs"
                            }`}>
                              <div className="font-mono font-bold text-[9px] uppercase tracking-wider text-amber-600 dark:text-gold-light/70 mb-1 flex justify-between items-center">
                                <span className="flex items-center gap-1">📝 Mi Nota Personal:</span>
                                <button
                                  onClick={() => deleteNote(getNoteKey(selectedBookName, selectedChapter, v.number))}
                                  className="text-red-500 hover:text-red-700 hover:underline cursor-pointer font-sans font-bold text-[9px] uppercase tracking-normal"
                                >
                                  borrar
                                </button>
                              </div>
                              <p className="font-serif italic text-[13px]">
                                "{verseNotes[getNoteKey(selectedBookName, selectedChapter, v.number)]}"
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Speaker Action button inside versicle line */}
                          <button
                            onClick={() => {
                              isPlayingRef.current = true;
                              speakVerse(v.number - 1);
                            }}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              audioState.activeVerseNumber === v.number
                                ? "text-gold-light bg-[#1a1a1a]"
                                : darkMode
                                ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                            }`}
                            style={{ opacity: audioState.activeVerseNumber === v.number ? 1 : undefined }}
                            title="Escuchar desde este versículo"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>

                          {/* Note Action button */}
                          <button
                            onClick={() => {
                              const k = getNoteKey(selectedBookName, selectedChapter, v.number);
                              setEditingNoteKey(k);
                              setEditingNoteText(verseNotes[k] || "");
                              setEditingNoteReference(`${selectedBookName} ${selectedChapter}:${v.number}`);
                            }}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              verseNotes[getNoteKey(selectedBookName, selectedChapter, v.number)]
                                ? darkMode
                                  ? "text-gold-light bg-gold-dark/25 border border-gold-light/20"
                                  : "text-amber-800 bg-amber-50 border border-amber-200/50"
                                : darkMode
                                ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                            }`}
                            title={verseNotes[getNoteKey(selectedBookName, selectedChapter, v.number)] ? "Editar nota de estudio" : "Agregar nota de estudio"}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Export Canvas Image Action button */}
                          <button
                            onClick={() => {
                              setExportingVerse({
                                bookName: selectedBookName,
                                chapter: selectedChapter,
                                number: v.number,
                                text: v.text
                              });
                            }}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              darkMode
                                ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                            }`}
                            title="Exportar como Imagen"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>

                          {/* Bookmark Action button in each verse row */}
                          <button
                            onClick={() => toggleBookmark(selectedBookName, selectedChapter, v)}
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              isBookmarked(selectedBookName, selectedChapter, v.number)
                                ? darkMode
                                  ? "text-gold-light bg-gold-dark/20 hover:bg-gold-dark/40"
                                  : "text-[#b25e00] bg-amber-50 hover:bg-amber-100/80 border border-amber-200/40"
                                : darkMode
                                ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                            }`}
                            title={isBookmarked(selectedBookName, selectedChapter, v.number) ? "Quitar de marcadores" : "Guardar en marcadores"}
                          >
                            <Bookmark className={`w-4 h-4 ${isBookmarked(selectedBookName, selectedChapter, v.number) ? "fill-current" : ""}`} />
                          </button>

                          {/* Copy Action button inside versicle line */}
                          <button
                            onClick={() =>
                              handleCopyVerse(selectedBookName, selectedChapter, v.number, v.text)
                            }
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                              darkMode ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]" : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                            }`}
                            title="Copiar versículo"
                          >
                            {copyFeedback === `${selectedBookName} ${selectedChapter}:${v.number}` ? (
                              <Check className="w-4 h-4 text-green-500 scale-110" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Navigation helpers between previous / next chapters */}
                  <div className={`border-t mt-12 pt-6 flex justify-between items-center ${
                    darkMode ? "border-dark-border/40" : "border-amber-200/40"
                  }`}>
                    <button
                      disabled={selectedChapter <= 1}
                      onClick={() => {
                        setSelectedChapter(prev => prev - 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`px-4.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedChapter <= 1
                          ? "opacity-30 cursor-not-allowed border-stone-200/20 text-stone-500"
                          : darkMode
                          ? "border-dark-border bg-dark-panel text-gold-light hover:border-gold-light/30 hover:bg-[#151515]"
                          : "border-amber-200 bg-[#fdfbf7] hover:bg-stone-50 text-amber-950"
                      }`}
                    >
                      ← Anterior
                    </button>

                    <span className={`text-xs font-mono font-bold tracking-widest ${
                      darkMode ? "text-stone-405" : "text-amber-900/70"
                    }`}>
                      {isBook3DMode ? "FOLIO" : "CAP."} {selectedChapter} / {currentBooksList.find((b) => b.name === selectedBookName)?.chapters || 1}
                    </span>

                    <button
                      disabled={
                        selectedChapter >=
                        (currentBooksList.find((b) => b.name === selectedBookName)?.chapters || 1)
                      }
                      onClick={() => {
                        setSelectedChapter(prev => prev + 1);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`px-4.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedChapter >=
                        (currentBooksList.find((b) => b.name === selectedBookName)?.chapters || 1)
                          ? "opacity-30 cursor-not-allowed border-stone-200/20 text-stone-500"
                          : darkMode
                          ? "border-dark-border bg-dark-panel text-gold-light hover:border-gold-light/30 hover:bg-[#151515]"
                          : "border-amber-200 bg-[#fdfbf7] hover:bg-stone-50 text-amber-950"
                      }`}
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>
              </div>

              {/* Informative advice */}
              <div className={`flex items-start gap-3 p-4 text-xs rounded-2xl transition-all border ${
                darkMode
                  ? "bg-gold-dark/10 border-gold-light/20 text-gold-light/95 shadow-md"
                  : "bg-amber-50/60 border-amber-200/50 text-amber-900"
              }`}>
                <Info className="w-5 h-5 shrink-0 text-amber-500" />
                <p className="leading-relaxed font-serif">
                  ¿Sabías que puedes guardar fragmentos de versículos en tu portapapeles con solo hacer clic en el botón copiar?
                  También puedes buscar por conceptos teológicos (como <span className="underline italic">paz, gracia, fe</span>)
                  en la pestaña de Búsquedas.
                </p>
              </div>
            </motion.section>
          )}

          {/* 2. SEARCH SCREEN (PANTALLA DE BÚSQUEDA) */}
          {activeTab === "busqueda" && (
            <motion.section
              key="busqueda_screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {/* HEADING DETAILS */}
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h2 className={`text-3xl font-display font-medium tracking-widest ${
                  darkMode ? "text-gold-light text-shadow-gold" : "text-amber-950"
                }`}>
                  EXPLORACIÓN DE LA PALABRA
                </h2>
                <p className={`text-xs sm:text-sm ${
                  darkMode ? "text-stone-400" : "text-stone-600 font-serif"
                }`}>
                  Encuentra versículos por palabras clave o explora temas clave preseleccionados.
                </p>
              </div>

              {/* SEARCH BLOCK */}
              <form
                id="search_form"
                onSubmit={handleSearchSubmit}
                className="relative max-w-2xl mx-auto flex gap-3 items-center"
              >
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold-light/60">
                    <Search className="w-5 h-5" />
                  </span>
                  <input
                    id="search_bible_input"
                    type="text"
                    placeholder="Palabras clave (ej: fe, paz, gracia, orar) o libros..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchHasNoResults(false);
                    }}
                    className={`w-full pl-11 pr-12 py-3.5 rounded-xl border font-sans text-sm transition-all focus:outline-none ${
                      triggerNoResultsShake ? "animate-input-shake" : ""
                    } ${
                      searchHasNoResults ? "animate-input-pulse" : ""
                    } ${
                      searchHasNoResults
                        ? darkMode
                          ? "border-red-500/80 bg-red-950/10 text-red-200 placeholder-red-900/60 focus:ring-red-500"
                          : "border-red-500/80 bg-red-50/50 text-red-950 placeholder-red-400 focus:ring-red-500 shadow-xs"
                        : darkMode
                        ? "bg-dark-panel border-dark-border text-stone-200 placeholder-stone-600 focus:ring-1 focus:ring-gold-light"
                        : "bg-white border-amber-200 text-stone-800 placeholder-stone-400 focus:ring-1 focus:ring-gold-light shadow-xs"
                    }`}
                  />
                  {/* The bible icon to the right of the bar triggers the search on click */}
                  <button
                    id="bible_icon_trigger"
                    type="submit"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gold-light hover:bg-gold-light/10 transition-all border-none bg-none outline-none cursor-pointer"
                    title="Hacer clic aquí para iniciar búsqueda"
                  >
                    <Book className="w-4.5 h-4.5" />
                  </button>
                </div>
                <button
                  type="submit"
                  className={`px-6 py-3.5 rounded-xl font-bold text-sm transition-all shadow-md cursor-pointer ${
                    darkMode
                      ? "bg-gold-dark border border-gold-light/40 text-gold-light hover:bg-[#1f1a0d]"
                      : "bg-amber-600 text-white hover:bg-amber-700 shadow-amber-600/10"
                  }`}
                >
                  Buscar
              </button>
            </form>

            {/* HISTORIAL Y RECOMENDACIONES (Only shown if no active search or theme selected) */}
            {!hasSearched && !activeTheme && (
              <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
                {/* Left Column: Recommendations */}
                <div className={`p-5 rounded-2xl border ${
                  darkMode ? "bg-dark-panel border-dark-border" : "bg-amber-50/20 border-amber-200/40"
                }`}>
                  <h3 className={`text-xs uppercase tracking-wider font-mono font-bold mb-4 flex items-center gap-2 ${
                    darkMode ? "text-gold-light" : "text-amber-950"
                  }`}>
                    <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                    Sugerencias de Estudio Personalizadas
                  </h3>
                  
                  <div className="space-y-3">
                    {getReadingSuggestions().map((sug, idx) => {
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            setSelectedBookName(sug.bookName);
                            setSelectedChapter(sug.chapter);
                            setActiveTab("lectura");
                          }}
                          className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                            darkMode
                              ? "bg-dark-content border-dark-border hover:border-gold-light/40 hover:bg-gold-light/[0.02]"
                              : "bg-white border-[#ebdcb2]/40 hover:bg-amber-50/40 hover:border-amber-300 shadow-2xs"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-600/15 text-amber-800 dark:text-gold-light px-2 py-0.5 rounded-md">
                              {sug.tag}
                            </span>
                            <span className={`text-[10px] font-mono ${darkMode ? "text-stone-400" : "text-stone-500"}`}>
                              {sug.title}
                            </span>
                          </div>
                          <p className={`text-xs ${darkMode ? "text-stone-300" : "text-stone-700"} font-serif mb-2`}>
                            {sug.description}
                          </p>
                          <span className="text-xs font-bold font-mono text-amber-700 dark:text-gold-light flex items-center gap-1 hover:underline">
                            {sug.bookName} {sug.chapter} <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: User History */}
                <div className="space-y-6">
                  {/* Historial de Lectura */}
                  <div className={`p-5 rounded-2xl border ${
                    darkMode ? "bg-dark-panel border-dark-border" : "bg-[#fdfcf7] border-amber-100"
                  }`}>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className={`text-xs uppercase tracking-wider font-mono font-bold flex items-center gap-2 ${
                        darkMode ? "text-gold-light" : "text-stone-850"
                      }`}>
                        <History className="w-4 h-4 text-amber-600" />
                        Historial de Lectura
                      </h3>
                      {readingHistory.length > 0 && (
                        <button
                          onClick={() => {
                            setReadingHistory([]);
                            localStorage.removeItem("rvr1960_reading_history");
                          }}
                          className="text-[10px] font-mono font-bold text-red-500 hover:underline cursor-pointer"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>

                    {readingHistory.length === 0 ? (
                      <p className="text-xs text-stone-500 font-serif italic py-4 text-center">
                        Aún no has leído ningún capítulo en este dispositivo.
                      </p>
                    ) : (
                      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        {readingHistory.map((h, i) => (
                          <div
                            key={i}
                            onClick={() => {
                              setSelectedBookName(h.bookName);
                              setSelectedChapter(h.chapter);
                              setActiveTab("lectura");
                            }}
                            className={`p-2 px-3 rounded-lg flex justify-between items-center cursor-pointer transition-all ${
                              darkMode
                                ? "bg-dark-content hover:bg-[#1f1b14] border border-[#2c2415]/30 hover:border-gold-light/20"
                                : "bg-white border border-amber-200/50 hover:bg-amber-50/30 hover:border-amber-300"
                            }`}
                          >
                            <span className="text-xs font-serif font-bold text-stone-800 dark:text-stone-300">
                              📖 {h.bookName} {h.chapter}
                            </span>
                            <span className={`text-[10px] font-mono ${darkMode ? "text-stone-500" : "text-stone-400"}`}>
                              {new Date(h.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Historial de Sugerencias y Términos Buscados */}
                  <div className={`p-5 rounded-2xl border ${
                    darkMode ? "bg-dark-panel border-dark-border" : "bg-[#fdfcf7] border-amber-100"
                  }`}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 className={`text-xs uppercase tracking-wider font-mono font-bold flex items-center gap-2 ${
                        darkMode ? "text-gold-light" : "text-[#78350f]"
                      }`}>
                        <Search className="w-4 h-4 text-amber-600" />
                        Búsquedas Recientes
                      </h3>
                      {searchHistory.length > 0 && (
                        <button
                          onClick={() => {
                            setSearchHistory([]);
                            localStorage.removeItem("rvr1960_search_history");
                          }}
                          className="text-[10px] font-mono font-bold text-red-500 hover:underline cursor-pointer"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>

                    {searchHistory.length === 0 ? (
                      <p className="text-xs text-stone-500 font-serif italic py-3 text-center">
                        Aún no has hecho ninguna búsqueda de sagradas escrituras.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {searchHistory.map((query, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              setSearchQuery(query);
                              const results = searchOfflineBible(query);
                              setSearchResults(results);
                              setHasSearched(true);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono tracking-wide transition-all border cursor-pointer hover:scale-102 ${
                              darkMode
                                ? "bg-dark-content border-dark-border text-gold-light hover:border-gold-light/40"
                                : "bg-white border-amber-250 text-stone-700 hover:border-amber-400"
                            }`}
                          >
                            🔍 {query}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* THEMATIC BUTTONS CONTAINER */}
              <div className="max-w-xl mx-auto space-y-3.5 text-center">
                <span className={`text-[10px] uppercase tracking-[0.2em] font-mono font-bold ${
                  darkMode ? "text-gold-light/50" : "text-amber-900/60"
                }`}>
                  O EXPLORA POR TEMA REINA VALERA
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    id="theme_familia"
                    type="button"
                    onClick={() => handleThemeClick("familia")}
                    className={`p-4 rounded-xl border text-xs font-mono uppercase tracking-wider transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      activeTheme === "familia"
                        ? darkMode
                          ? "bg-gold-dark text-gold-light border-gold-light shadow-[0_0_15px_rgba(255,224,130,0.15)]"
                          : "bg-amber-200 text-amber-950 border-amber-300 shadow-sm font-bold"
                        : darkMode
                        ? "bg-dark-panel border-dark-border text-stone-400 hover:text-gold-light hover:bg-dark-sidebar hover:border-gold-light/30"
                        : "bg-stone-50 border-amber-100 text-stone-700 hover:bg-amber-50/50"
                    }`}
                  >
                    <span>✨ Familia</span>
                  </button>
                  <button
                    id="theme_salud"
                    type="button"
                    onClick={() => handleThemeClick("salud")}
                    className={`p-4 rounded-xl border text-xs font-mono uppercase tracking-wider transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      activeTheme === "salud"
                        ? darkMode
                          ? "bg-gold-dark text-gold-light border-gold-light shadow-[0_0_15px_rgba(255,224,130,0.15)]"
                          : "bg-amber-200 text-amber-950 border-amber-300 shadow-sm font-bold"
                        : darkMode
                        ? "bg-dark-panel border-dark-border text-stone-400 hover:text-gold-light hover:bg-dark-sidebar hover:border-gold-light/30"
                        : "bg-stone-50 border-amber-100 text-stone-700 hover:bg-amber-50/50"
                    }`}
                  >
                    <span>❤️ Salud</span>
                  </button>
                  <button
                    id="theme_hijos"
                    type="button"
                    onClick={() => handleThemeClick("hijos")}
                    className={`p-4 rounded-xl border text-xs font-mono uppercase tracking-wider transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      activeTheme === "hijos"
                        ? darkMode
                          ? "bg-gold-dark text-gold-light border-gold-light shadow-[0_0_15px_rgba(255,224,130,0.15)]"
                          : "bg-amber-200 text-amber-950 border-amber-300 shadow-sm font-bold"
                        : darkMode
                        ? "bg-dark-panel border-dark-border text-stone-400 hover:text-gold-light hover:bg-dark-sidebar hover:border-gold-light/30"
                        : "bg-stone-50 border-amber-100 text-stone-700 hover:bg-amber-50/50"
                    }`}
                  >
                    <span>👶 Hijos</span>
                  </button>
                  <button
                    id="theme_consejos"
                    type="button"
                    onClick={() => handleThemeClick("consejos")}
                    className={`p-4 rounded-xl border text-xs font-mono uppercase tracking-wider transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      activeTheme === "consejos"
                        ? darkMode
                          ? "bg-gold-dark text-gold-light border-gold-light shadow-[0_0_15px_rgba(255,224,130,0.15)]"
                          : "bg-amber-200 text-amber-950 border-amber-300 shadow-sm font-bold"
                        : darkMode
                        ? "bg-dark-panel border-dark-border text-stone-400 hover:text-gold-light hover:bg-dark-sidebar hover:border-gold-light/30"
                        : "bg-stone-50 border-amber-100 text-stone-700 hover:bg-amber-50/50"
                    }`}
                  >
                    <span>💡 Consejos</span>
                  </button>
                </div>
              </div>

              {/* SEARCH / CATEGORY RESULTS RENDERER */}
              <div className="max-w-3xl mx-auto mt-4">
                {/* A: Theme selected results */}
                {activeTheme && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className={`text-xs uppercase tracking-wider font-mono font-bold flex items-center gap-1.5 ${
                        darkMode ? "text-gold-light/70" : "text-amber-900"
                      }`}>
                        <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                        Versículos Clave Tema:{" "}
                        <span className={`capitalize underline ${
                          darkMode ? "text-gold-light" : "text-amber-950"
                        }`}>
                          {activeTheme}
                        </span>
                      </h3>
                      <button
                        onClick={() => setActiveTheme(null)}
                        className={`text-xs font-mono font-bold cursor-pointer hover:underline ${
                          darkMode ? "text-stone-400 hover:text-gold-light" : "text-stone-500 hover:text-stone-900"
                        }`}
                      >
                        Limpiar tema
                      </button>
                    </div>

                    <div className="grid gap-4">
                      {THEMATIC_VERSES[activeTheme]?.map((v, i) => (
                        <div
                          key={i}
                          className={`p-6 rounded-2xl border transition-all relative group ${
                            darkMode
                              ? "bg-dark-content border-dark-border text-gold-light hover:border-gold-light/20 shadow-md"
                              : "bg-white border-amber-100 text-stone-800 hover:border-amber-250 shadow-xs"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <span className={`font-mono text-xs font-bold px-3 py-1 rounded-lg border ${
                              darkMode ? "bg-gold-dark/40 border-gold-light/20 text-gold-light" : "bg-amber-100 border-amber-200 text-amber-950"
                            }`}>
                              {v.reference}
                            </span>
                            <div className="flex gap-2">
                              {/* Copy verse */}
                              <button
                                onClick={() => handleCopyThemeVerse(v.reference, v.text)}
                                className={`p-1.5 px-3 text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer border ${
                                  darkMode ? "text-stone-400 border-transparent hover:text-gold-light hover:bg-[#1a1a1a]" : "text-stone-500 border-stone-100 hover:text-amber-950 hover:bg-stone-50"
                                }`}
                                title="Copiar versículo al portapapeles"
                              >
                                {copyFeedback === v.reference ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-green-500" />
                                    <span className="text-[10px] text-green-500 font-semibold">Copiado</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span className="text-[10px]">Copiar</span>
                                  </>
                                )}
                              </button>

                              {/* Teleport book chapter */}
                              <button
                                onClick={() => {
                                  // Parse book name and chapter
                                  const parts = v.reference.split(" ");
                                  let bk = parts[0];
                                  let rest = parts[1];
                                  if (parts.length === 3) {
                                    bk = `${parts[0]} ${parts[1]}`;
                                    rest = parts[2];
                                  }
                                  const ch = rest ? parseInt(rest.split(":")[0]) || 1 : 1;
                                  jumpToVerse(bk, ch);
                                }}
                                className={`p-1.5 px-3 text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer border ${
                                  darkMode ? "text-stone-400 border-transparent hover:text-gold-light hover:bg-[#1a1a1a]" : "text-stone-500 border-stone-100 hover:text-amber-950 hover:bg-stone-50"
                                }`}
                                title="Saltar al capítulo bíblico completo"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Leer cap.</span>
                              </button>
                            </div>
                          </div>
                          <p className="font-serif leading-relaxed italic tracking-wide text-base"
                             style={{ color: darkMode ? "#FFE082" : "#1c1917" }}>
                            "{v.text}"
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* B: Regular query search results */}
                {hasSearched && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className={`text-xs uppercase tracking-wider font-mono font-bold ${
                        darkMode ? "text-gold-light/70" : "text-amber-900"
                      }`}>
                        RESULTADOS DE BÚSQUEDA:{" "}
                        <span className="font-sans px-2.5 py-1 rounded-md bg-stone-100 dark:bg-dark-panel text-stone-600 dark:text-gold-light italic">
                          "{searchResults.length} versículos encontrados"
                        </span>
                      </h3>
                      <button
                        onClick={() => {
                          setHasSearched(false);
                          setSearchResults([]);
                          setSearchQuery("");
                          setSearchHasNoResults(false);
                        }}
                        className={`text-xs font-mono font-bold cursor-pointer hover:underline ${
                          darkMode ? "text-stone-400 hover:text-gold-light" : "text-stone-500"
                        }`}
                      >
                        Cerrar búsqueda
                      </button>
                    </div>

                    {searchResults.length === 0 ? (
                      <div className={`text-center p-12 rounded-2xl flex flex-col items-center justify-center space-y-3 border ${
                        darkMode ? "bg-dark-panel border-dark-border" : "bg-white border-amber-100 shadow-sm"
                      }`}>
                        <AlertCircle className="w-10 h-10 text-stone-500" />
                        <h4 className="font-serif text-lg font-bold">
                          Sin resultados de concordancia
                        </h4>
                        <p className="text-xs text-stone-500 max-w-sm font-serif">
                          Prueba con palabras recurrentes como 'fe', 'amor', 'salvación', o busca por el
                          nombre de libros como 'Juan' o 'Génesis'.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-4 font-serif">
                        {searchResults.map((r, i) => (
                          <div
                            key={i}
                            className={`p-5 rounded-2xl border transition-all ${
                              darkMode
                                ? "bg-dark-content border-dark-border text-gold-light shadow-sm"
                                : "bg-white border-amber-100 text-stone-800 shadow-xs"
                            }`}
                          >
                            <div className="flex justify-between items-start mb-2.5">
                              <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                                darkMode ? "bg-gold-dark/30 border-gold-light/20 text-gold-light" : "bg-amber-50 border-amber-100 text-amber-900"
                              }`}>
                                {r.reference}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleCopyThemeVerse(r.reference, r.text)}
                                  className={`p-1 text-stone-400 hover:text-gold-light rounded transition-colors cursor-pointer`}
                                  title="Copiar"
                                >
                                  {copyFeedback === r.reference ? (
                                    <Check className="w-4 h-4 text-green-500" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  onClick={() => jumpToVerse(r.bookName, r.chapter)}
                                  className={`p-1 text-stone-400 hover:text-gold-light rounded transition-colors cursor-pointer flex items-center text-xs`}
                                  title="Leer capítulo completo"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <p className="leading-relaxed text-base italic"
                               style={{ color: darkMode ? "#FFE082" : "#1c1917" }}>
                              {r.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Default search view helpers */}
                {!activeTheme && !hasSearched && (
                  <div
                    className={`p-8 rounded-2xl border transition-all text-center space-y-4 ${
                      darkMode ? "bg-dark-panel/40 border-dark-border/60" : "bg-orange-50/10 border-orange-100/50"
                    }`}
                  >
                    <BookOpen className="w-10 h-10 text-amber-500 mx-auto opacity-70 animate-pulse" />
                    <div>
                      <h4 className={`font-display text-lg font-bold tracking-wider ${
                        darkMode ? "text-gold-light" : "text-amber-950"
                      }`}>
                        Índice Temático y Búsqueda Concordante
                      </h4>
                      <p className={`text-xs max-w-md mx-auto mt-2 leading-relaxed ${
                        darkMode ? "text-stone-400" : "text-stone-500 font-serif"
                      }`}>
                        Selecciona uno de los cuatro temas predefinidos de arriba para revelar versículos
                        bíblicos reales de la Biblia Reina Valera 1960 relacionados a la familia, salud, hijos y consejos. También puedes buscar
                        cualquier palabra libremente. El motor de búsqueda funciona completamente en modo
                        offline.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* 3. GAMES SCREEN (PANTALLA DE JUEGOS) */}
          {activeTab === "juegos" && (
            <motion.section
              key="juegos_screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* HEADING DETAILS */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-b border-stone-200/55 dark:border-dark-border pb-4 gap-4">
                <div className="text-center sm:text-left">
                  <div className={`text-[10px] uppercase tracking-[0.2em] font-mono mb-1 font-bold ${
                    darkMode ? "text-gold-light/50" : "text-amber-900/60"
                  }`}>
                    Estudio Interactivo RVR1960
                  </div>
                  <h2 className={`text-2xl font-display font-medium flex items-center justify-center sm:justify-start gap-2.5 ${
                    darkMode ? "text-gold-light" : "text-stone-900"
                  }`}>
                    <Gamepad2 className="w-5.5 h-5.5 text-amber-500" />
                    Salón de Juegos Bíblicos
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    Estudia la Biblia de una manera interactiva y memoriza versículos jugando.
                  </p>
                </div>

                {/* Mini switches for selecting target game */}
                <div className={`flex rounded-xl p-1 gap-1.5 border items-stretch ${
                  darkMode ? "bg-[#161410] border-dark-border" : "bg-stone-100 border-amber-100/50"
                }`}>
                  <button
                    id="game_select_trivia"
                    onClick={() => setActiveGame("trivia")}
                    className={`px-5 py-2.5 text-xs font-mono font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer border-b-4 active:translate-y-[1px] active:border-b-2 ${
                      activeGame === "trivia"
                        ? "bg-[#2a2312] text-[#FFD700] border-[#FFD700]/70 shadow-md"
                        : "text-stone-550 dark:text-stone-400 hover:text-[#FFD700] border-transparent"
                    }`}
                  >
                    1. Trivia Bíblica
                  </button>
                  <button
                    id="game_select_completar"
                    onClick={() => {
                      setActiveGame("completar");
                      // Reset states
                      setWordFillInput("");
                      setIsWordFillSubmitted(false);
                    }}
                    className={`px-5 py-2.5 text-xs font-mono font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer border-b-4 active:translate-y-[1px] active:border-b-2 ${
                      activeGame === "completar"
                        ? "bg-[#2a2312] text-[#FFD700] border-[#FFD700]/70 shadow-md"
                        : "text-stone-550 dark:text-stone-400 hover:text-[#FFD700] border-transparent"
                    }`}
                  >
                    2. Completar Frases
                  </button>
                </div>
              </div>

              {/* GAME CONTAINER PANELS */}
              <div className="max-w-2xl mx-auto">
                <AnimatePresence mode="wait">
                  {/* GAME A: TRIVIA */}
                  {activeGame === "trivia" && (
                    <motion.div
                      key="trivia_subgame"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                      className={`p-6 sm:p-8 rounded-3xl border transition-all ${
                        darkMode ? "bg-dark-panel border-dark-border shadow-lg" : "bg-white border-amber-100 shadow-sm"
                      }`}
                    >
                      {/* Finish details state */}
                      {triviaFinished ? (
                        <div className="text-center py-6 space-y-6">
                          <div className="w-16 h-16 bg-[#FFD700]/10 text-[#FFD700] rounded-full flex items-center justify-center mx-auto border border-[#FFD700]/30 shadow-[0_0_15px_rgba(255,215,0,0.1)]">
                            <Award className="w-9 h-9 text-[#FFD700]" />
                          </div>

                          <div className="space-y-3">
                            <h3 className={`font-display text-2xl font-black tracking-tight ${
                              darkMode ? "text-[#FFD700]" : "text-stone-900"
                            }`}>
                              ¡Trivia Completada!
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 font-serif max-w-sm mx-auto">
                              Hemos evaluado tus respuestas. Tu tasa de conocimiento y comprensión de las Sagradas Escrituras es de:
                            </p>
                            
                            {/* Percentage Metric Display */}
                            <div className="py-2">
                              <span className="text-6xl font-mono font-black text-[#FFD700] tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                {Math.round((triviaScore / TRIVIA_QUESTIONS.length) * 100)}%
                              </span>
                              <div className="text-xs text-stone-500 font-mono mt-1">
                                ({triviaScore} aciertos de {TRIVIA_QUESTIONS.length} preguntas)
                              </div>
                              <div className="w-48 h-3 bg-stone-900 rounded-full mx-auto overflow-hidden border border-stone-800 p-0.5 mt-2">
                                <div 
                                  className="h-full bg-gradient-to-r from-amber-600 to-[#FFD700] rounded-full transition-all duration-1000"
                                  style={{ width: `${Math.round((triviaScore / TRIVIA_QUESTIONS.length) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Level evaluation feedback based on score */}
                          <div className={`p-5 rounded-2xl max-w-sm mx-auto border-2 ${
                            darkMode ? "bg-[#14120e] border-[#FFD700]/20 text-stone-200" : "bg-[#fcfaf5] border-amber-200 text-stone-800"
                          }`}>
                            <span className="text-[9px] font-mono font-bold text-[#FFD700] tracking-widest block uppercase">
                              NIVEL DE METRICA ALCANZADO
                            </span>
                            <span className="text-base font-bold mt-1.5 block text-[#FFD700] font-sans">
                              {triviaScore === TRIVIA_QUESTIONS.length
                                ? "👑 Maestro Exégeta de la Palabra"
                                : triviaScore >= 40
                                ? "⚔️ Erudito y Guerrero de la Fe"
                                : triviaScore >= 25
                                ? "📖 Lector Constante de las Escrituras"
                                : "🌱 Aprendiz Temeroso del Señor"}
                            </span>
                            <p className="text-xs text-stone-400 dark:text-stone-300 mt-2 font-serif leading-relaxed">
                              {triviaScore === TRIVIA_QUESTIONS.length
                                ? "Has respondido perfectamente cada una de las preguntas de la trivia. Excelente discernimiento bíblico."
                                : triviaScore >= 40
                                ? "Posees un grandioso conocimiento bíblico general. ¡Sigue meditando en la Palabra día y noche!"
                                : triviaScore >= 25
                                ? "Vas por una excelente senda conociendo los pasajes y personajes principales. ¡Profundiza tu lectura!"
                                : "Excelente intento. Lee más capítulos bíblicos e infunde sabiduría en tu corazón para la próxima."}
                            </p>
                          </div>

                          {/* 3D Gold Styled Interactive Button */}
                          <button
                            id="reset_trivia_btn"
                            onClick={restartTrivia}
                            className="px-6 py-3.5 rounded-xl font-mono font-black text-sm uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 bg-amber-600 border-b-amber-800 border-r-amber-700 hover:bg-amber-500 text-[#FFD700] active:translate-y-[2px] active:border-b-2 shadow-lg hover:shadow-xl flex items-center justify-center gap-2 mx-auto"
                          >
                            <RotateCcw className="w-4 h-4 text-[#FFD700]" />
                            <span>Reiniciar Trivia</span>
                          </button>
                        </div>
                      ) : (
                        /* Standard Trivia playstate loop */
                        <div className="space-y-6">
                          {/* Stat bar */}
                          <div className="flex justify-between items-center text-[10px] text-stone-500 dark:text-gold-light/40 font-mono tracking-wider">
                            <span>TRIVIA BÍBLICA RVR1960</span>
                            <span className={`px-3 py-1 rounded-full font-bold border ${
                              darkMode ? "bg-dark-content border-dark-border text-gold-light/60" : "bg-stone-50 border-stone-200/40 text-stone-600"
                            }`}>
                              MÓDULO {currentTriviaIndex + 1} DE {TRIVIA_QUESTIONS.length}
                            </span>
                          </div>

                          {/* Question body */}
                          <div className="space-y-4">
                            <h3 className={`font-serif text-lg sm:text-xl font-medium leading-relaxed ${
                              darkMode ? "text-gold-light" : "text-stone-900"
                            }`}>
                              {TRIVIA_QUESTIONS[currentTriviaIndex].question}
                            </h3>

                            {/* Options lists selection */}
                            <div className="grid gap-3 pt-2">
                              {TRIVIA_QUESTIONS[currentTriviaIndex].options.map((opt) => {
                                let btnStyle = darkMode
                                  ? "bg-dark-content border-dark-border text-stone-300 hover:border-gold-light/20 hover:bg-dark-content/80"
                                  : "border-stone-200 bg-stone-50 text-stone-850 hover:bg-stone-50/50";
                                const isSelected = selectedTriviaOption === opt;

                                if (isTriviaSubmitted) {
                                  const isCorrectAnswer = opt === TRIVIA_QUESTIONS[currentTriviaIndex].answer;
                                  if (isCorrectAnswer) {
                                    btnStyle = darkMode
                                      ? "bg-green-950/40 border-green-700/60 text-green-300 font-semibold shadow-sm"
                                      : "bg-green-50 border-green-200 text-green-900 font-semibold shadow-xs";
                                  } else if (isSelected) {
                                    btnStyle = darkMode
                                      ? "bg-red-950/40 border-red-700/60 text-red-300 font-medium"
                                      : "bg-red-50 border-red-200 text-red-900 font-medium";
                                  } else {
                                    btnStyle = darkMode
                                      ? "opacity-40 bg-dark-content/20 border-dark-border/40 text-stone-500"
                                      : "opacity-45 border-stone-150 text-stone-400";
                                  }
                                } else if (isSelected) {
                                  btnStyle = darkMode
                                    ? "border-gold-light bg-gold-dark/40 text-gold-light font-bold shadow-[0_0_12px_rgba(255,224,130,0.1)]"
                                    : "border-amber-600 bg-amber-500/10 text-amber-950 font-bold shadow-xs";
                                }

                                return (
                                  <button
                                    key={opt}
                                    onClick={() => handleSelectTriviaOption(opt)}
                                    disabled={isTriviaSubmitted}
                                    className={`w-full p-4 rounded-xl border text-sm text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                                  >
                                    <span className="font-serif leading-relaxed">{opt}</span>
                                    {isTriviaSubmitted && opt === TRIVIA_QUESTIONS[currentTriviaIndex].answer && (
                                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 animate-bounce" />
                                    )}
                                    {isTriviaSubmitted && isSelected && opt !== TRIVIA_QUESTIONS[currentTriviaIndex].answer && (
                                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Submit / Advance indicators */}
                          <div className="space-y-4 pt-4 border-t border-stone-200/50 dark:border-dark-border">
                            {isTriviaSubmitted ? (
                              <motion.div
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`p-5 rounded-2xl space-y-2 text-xs border ${
                                  darkMode
                                    ? "bg-dark-content border-dark-border text-stone-300"
                                    : "bg-amber-50/50 border-amber-100 text-stone-700 shadow-xs"
                                }`}
                              >
                                <span className={`font-mono font-bold block uppercase tracking-wider text-[9px] ${
                                  darkMode ? "text-amber-400" : "text-amber-805"
                                }`}>
                                  Explicación Bíblica
                                </span>
                                <p className="leading-relaxed font-serif text-sm italic">
                                  {TRIVIA_QUESTIONS[currentTriviaIndex].explanation}
                                </p>
                              </motion.div>
                            ) : null}

                            <div className="flex justify-between items-center header_actions">
                              {/* Left score tracker */}
                              <div className="text-xs font-mono text-stone-400">
                                Aciertos: <span className="font-bold text-green-500">{triviaScore}</span>
                              </div>

                              {/* Navigation button logic */}
                              {!isTriviaSubmitted ? (
                                <button
                                  id="submit_trivia_ans"
                                  onClick={submitTriviaAnswer}
                                  disabled={!selectedTriviaOption}
                                  className={`px-6 py-3.5 rounded-xl font-mono font-black text-xs uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 ${
                                    selectedTriviaOption
                                      ? "bg-amber-600 border-b-amber-800 border-r-amber-700 hover:bg-amber-500 text-[#FFD700] active:translate-y-[2px] active:border-b-2 shadow-lg"
                                      : "bg-stone-800 border-b-stone-900 border-r-stone-850 text-stone-500 cursor-not-allowed"
                                  }`}
                                >
                                  Responder
                                </button>
                              ) : (
                                <button
                                  id="next_trivia_quest"
                                  onClick={nextTriviaQuestion}
                                  className="px-6 py-3.5 rounded-xl font-mono font-black text-xs uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 bg-[#1c1a16] border-b-[#FFD700]/70 border-r-[#FFD700]/50 text-[#FFD700] hover:bg-[#28231c] active:translate-y-[2px] active:border-b-2 shadow-lg flex items-center justify-center gap-1.5"
                                >
                                  <span>
                                    {currentTriviaIndex < TRIVIA_QUESTIONS.length - 1
                                      ? "Siguiente Pregunta"
                                      : "Finalizar Trivia"}
                                  </span>
                                  <ArrowRight className="w-4 h-4 text-[#FFD700]" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* GAME B: COMPLETAR LA PALABRA */}
                  {activeGame === "completar" && (
                    <motion.div
                      key="completar_subgame"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className={`p-6 sm:p-8 rounded-3xl border transition-all ${
                        darkMode ? "bg-dark-panel border-dark-border shadow-lg" : "bg-white border-amber-100 shadow-sm"
                      }`}
                    >
                      {wordFillFinished ? (
                        <div className="text-center py-6 space-y-6">
                          <div className="w-16 h-16 bg-[#FFD700]/10 text-[#FFD700] rounded-full flex items-center justify-center mx-auto border border-[#FFD700]/30 shadow-[0_0_15px_rgba(255,215,0,0.1)]">
                            <Award className="w-9 h-9 text-[#FFD700]" />
                          </div>

                          <div className="space-y-3">
                            <h3 className={`font-display text-2xl font-black tracking-tight ${
                              darkMode ? "text-[#FFD700]" : "text-stone-900"
                            }`}>
                              ¡Memorización Completa!
                            </h3>
                            <p className="text-xs text-stone-500 dark:text-stone-400 font-serif max-w-sm mx-auto">
                              Tu tasa de memorización y precisión de escritura bíblica es de:
                            </p>
                            
                            {/* Percentage progress bar */}
                            <div className="py-2">
                              <span className="text-6xl font-mono font-black text-[#FFD700] tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                {Math.round((wordFillScore / WORDFILL_QUESTIONS.length) * 100)}%
                              </span>
                              <div className="text-xs text-stone-500 font-mono mt-1">
                                ({wordFillScore} completados correctamente de {WORDFILL_QUESTIONS.length} versículos)
                              </div>
                              <div className="w-48 h-3 bg-stone-900 rounded-full mx-auto overflow-hidden border border-stone-800 p-0.5 mt-2">
                                <div 
                                  className="h-full bg-gradient-to-r from-amber-600 to-[#FFD700] rounded-full transition-all duration-1000"
                                  style={{ width: `${Math.round((wordFillScore / WORDFILL_QUESTIONS.length) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Level evaluation feedback based on score */}
                          <div className={`p-5 rounded-2xl max-w-sm mx-auto border-2 ${
                            darkMode ? "bg-[#14120e] border-[#FFD700]/20 text-stone-200" : "bg-[#fcfaf5] border-amber-200 text-stone-800"
                          }`}>
                            <span className="text-[9px] font-mono font-bold text-[#FFD700] tracking-widest block uppercase">
                              MÉTRICA DE MEMORIZACIÓN OBTENIDA
                            </span>
                            <span className="text-base font-bold mt-1.5 block text-[#FFD700] font-sans">
                              {wordFillScore === WORDFILL_QUESTIONS.length
                                ? "🏆 Mente de Acero Celestial"
                                : wordFillScore >= 40
                                ? "⚓ Consolidador Fiel del Verso"
                                : wordFillScore >= 25
                                ? "📖 Memorizador en Crecimiento"
                                : "🌱 Cultivador del Verbo"}
                            </span>
                            <p className="text-xs text-stone-400 dark:text-stone-300 mt-2 font-serif leading-relaxed">
                              {wordFillScore === WORDFILL_QUESTIONS.length
                                ? "¡Excelente! Has guardado perfectamente los versos en las tablas de tu corazón de manera milimétrica."
                                : wordFillScore >= 40
                                ? "Muy bien. Has memorizado la inmensa mayoría de las oraciones centrales. Medita a diario para afianzar el resto."
                                : wordFillScore >= 25
                                ? "Vas por un buen camino memorizando versículos claves. ¡Sigue ejercitando las tablas de tu memoria!"
                                : "Sigue practicando. El estudio diario es la clave para fijar cada fragmento bíblico en tu mente."}
                            </p>
                          </div>

                          {/* Interactive 3D play button */}
                          <button
                            id="reset_wordfill_btn"
                            onClick={restartWordFill}
                            className="px-6 py-3.5 rounded-xl font-mono font-black text-sm uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 bg-amber-600 border-b-amber-800 border-r-amber-700 hover:bg-amber-500 text-[#FFD700] active:translate-y-[2px] active:border-b-2 shadow-lg hover:shadow-xl flex items-center justify-center gap-2 mx-auto"
                          >
                            <RotateCcw className="w-4 h-4 text-[#FFD700]" />
                            <span>Jugar otra vez</span>
                          </button>
                        </div>
                      ) : (
                        /* Standard Wordfill active game loop */
                        <div className="space-y-6">
                          {/* Stat headers */}
                          <div className="flex justify-between items-center text-[10px] text-stone-500 dark:text-gold-light/40 font-mono tracking-wider">
                            <span>COMPLETAR LA ESCRITURA</span>
                            <span className={`px-3 py-1 rounded-full font-bold border ${
                              darkMode ? "bg-dark-content border-dark-border text-gold-light/60" : "bg-stone-50 border-stone-200/40 text-stone-600"
                            }`}>
                              PREGUNTA {currentWordFillIndex + 1} DE {WORDFILL_QUESTIONS.length}
                            </span>
                          </div>

                          {/* Verse display template with missing word */}
                          <div className={`p-6 sm:p-8 rounded-2xl border text-center ${
                            darkMode ? "bg-dark-content border-dark-border/40" : "bg-stone-50 border-amber-100"
                          }`}>
                            <q className="font-serif text-lg leading-relaxed italic tracking-wide"
                               style={{ color: darkMode ? "#FFE082" : "#1c1917" }}>
                              {/* Highlight the blanks as an input reference */}
                              {WORDFILL_QUESTIONS[currentWordFillIndex].verseTemplate.split("________").map((part, index, arr) => (
                                <span key={index}>
                                  {part}
                                  {index < arr.length - 1 && (
                                    <span className={`border-b-2 px-4 py-1 not-italic font-bold bg-amber-500/5 inline-block min-w-28 text-center animate-pulse ${
                                      darkMode ? "border-gold-light text-gold-light bg-gold-light/5" : "border-amber-600 text-amber-700"
                                    }`}>
                                      {isWordFillSubmitted
                                        ? WORDFILL_QUESTIONS[currentWordFillIndex].missingWord
                                        : wordFillInput || "..."}
                                    </span>
                                  )}
                                </span>
                              ))}
                            </q>
                            <span className="block mt-4 font-mono text-xs font-bold text-amber-505 dark:text-gold-light/60">
                              — {WORDFILL_QUESTIONS[currentWordFillIndex].reference}
                            </span>
                          </div>

                          {/* Feedback results panel */}
                          {isWordFillSubmitted && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className={`p-4 rounded-xl border flex items-start gap-3 text-sm ${
                                isWordFillCorrect
                                  ? "bg-green-500/10 border-green-500/20 text-green-800 dark:text-green-300"
                                  : "bg-red-500/10 border-red-500/20 text-red-800 dark:text-red-300"
                              }`}
                            >
                              {isWordFillCorrect ? (
                                <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                              ) : (
                                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                              )}
                              <div>
                                <h4 className="font-bold font-mono text-xs uppercase tracking-wide">
                                  {isWordFillCorrect ? "¡Respuesta Correcta!" : "Respuesta Incorrecta"}
                                </h4>
                                <p className="text-sm mt-1 leading-relaxed font-serif italic">
                                  El texto original cita: "
                                  {WORDFILL_QUESTIONS[currentWordFillIndex].verseTemplate.replace(
                                    "________",
                                    WORDFILL_QUESTIONS[currentWordFillIndex].missingWord
                                  )}
                                  "
                                </p>
                              </div>
                            </motion.div>
                          )}

                          {/* Controls submission input */}
                          <form onSubmit={handleWordFillSubmit} className="space-y-4">
                            {!isWordFillSubmitted ? (
                              <div className="flex flex-col gap-2">
                                <label className="text-[10px] uppercase font-mono font-bold tracking-wider text-stone-500 dark:text-gold-light/40">
                                  Escribe la palabra faltante aquí
                                </label>
                                <div className="flex gap-2">
                                  <input
                                    id="word_fill_answer_input"
                                    type="text"
                                    placeholder="Ej: palabra, amor, tierra, sabiduría..."
                                    value={wordFillInput}
                                    onChange={(e) => setWordFillInput(e.target.value)}
                                    disabled={isWordFillSubmitted}
                                    className={`flex-1 p-3.5 rounded-xl border text-sm transition-all focus:outline-none ${
                                      darkMode
                                        ? "bg-dark-content border-dark-border text-gold-light placeholder-stone-605 focus:border-gold-light focus:ring-1 focus:ring-gold-light/20"
                                        : "bg-stone-50 border-stone-200 text-stone-850 placeholder-stone-400 focus:border-amber-550 focus:ring-1 focus:ring-amber-500/20"
                                    }`}
                                  />
                                  <button
                                    id="word_fill_submit_btn"
                                    type="submit"
                                    disabled={!wordFillInput.trim()}
                                    className={`px-6 py-3.5 rounded-xl font-mono font-black text-xs uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 ${
                                      wordFillInput.trim()
                                        ? "bg-amber-600 border-b-amber-800 border-r-amber-700 hover:bg-amber-500 text-[#FFD700] active:translate-y-[2px] active:border-b-2 shadow-lg"
                                        : "bg-stone-800 border-b-stone-900 border-r-stone-850 text-stone-500 cursor-not-allowed"
                                    }`}
                                  >
                                    Verificar
                                  </button>
                                </div>
                              </div>
                            ) : null}

                            {/* Help clue elements */}
                            <div className="flex flex-col gap-3">
                              {showWordFillClue ? (
                                <div className={`p-4 border rounded-xl text-xs font-serif leading-relaxed italic ${
                                  darkMode ? "bg-dark-content/60 border-dark-border text-stone-300" : "bg-stone-100 border-stone-200 text-stone-600"
                                }`}>
                                  <strong>Pista Contextual:</strong>{" "}
                                  {WORDFILL_QUESTIONS[currentWordFillIndex].clue}
                                </div>
                              ) : !isWordFillSubmitted ? (
                                <button
                                  id="word_fill_clue_btn"
                                  type="button"
                                  onClick={() => setShowWordFillClue(true)}
                                  className="text-xs text-amber-600 dark:text-amber-400 font-mono font-bold hover:underline flex items-center gap-1 w-max cursor-pointer"
                                >
                                  💡 Revelar pista de ayuda
                                </button>
                              ) : null}
                            </div>

                            {/* Base controllers */}
                            <div className="border-t border-stone-200/55 dark:border-dark-border pt-4 flex justify-between items-center text-xs">
                              <span className="font-mono text-stone-500 dark:text-stone-400">
                                Aciertos:{" "}
                                <span className="font-bold text-green-500">{wordFillScore}</span>
                              </span>

                              {isWordFillSubmitted && (
                                <button
                                  id="word_fill_next_btn"
                                  type="button"
                                  onClick={nextWordFill}
                                  className="px-6 py-3.5 rounded-xl font-mono font-black text-xs uppercase tracking-widest transition-all cursor-pointer border-b-4 border-r-2 bg-[#1c1a16] border-b-[#FFD700]/70 border-r-[#FFD700]/50 text-[#FFD700] hover:bg-[#28231c] active:translate-y-[2px] active:border-b-2 shadow-lg flex items-center justify-center gap-1.5"
                                >
                                  <span>
                                    {currentWordFillIndex < WORDFILL_QUESTIONS.length - 1
                                      ? "Siguiente Versículo"
                                      : "Finalizar Desafío"}
                                  </span>
                                  <ArrowRight className="w-4 h-4 text-[#FFD700]" />
                                </button>
                              )}
                            </div>
                          </form>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>
          )}

          {/* 4. BOOKMARKS SCREEN (PANTALLA DE MARCADORES) */}
          {activeTab === "marcadores" && (
            <motion.section
              key="marcadores_screen"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {/* HEADING DETAILS */}
              <div className="text-center max-w-xl mx-auto space-y-3">
                <h2 className={`text-3xl font-display font-medium tracking-widest ${
                  darkMode ? "text-gold-light text-shadow-gold" : "text-amber-950"
                }`}>
                  ESTUDIO Y MARCADORES
                </h2>
                <p className={`text-xs sm:text-sm ${
                  darkMode ? "text-stone-400" : "text-stone-600 font-serif"
                }`}>
                  Administra y repasa tus escrituras preferidas y tus notas de análisis personal.
                </p>
              </div>

              {/* Sub tab selectors for Bookmarks screen */}
              <div className="flex justify-center max-w-md mx-auto">
                <div className="flex w-full p-1 rounded-2xl bg-stone-100 dark:bg-dark-panel border dark:border-dark-border gap-1">
                  <button
                    onClick={() => setBookmarksActiveSubTab("favoritos")}
                    className={`flex-1 py-2.5 text-xs font-mono font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      bookmarksActiveSubTab === "favoritos"
                        ? "bg-amber-600 dark:bg-gold-dark text-white dark:text-gold-light shadow-md"
                        : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                    <span>Favoritos ({bookmarkedVerses.length})</span>
                  </button>
                  <button
                    onClick={() => setBookmarksActiveSubTab("notas")}
                    className={`flex-1 py-2.5 text-xs font-mono font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      bookmarksActiveSubTab === "notas"
                        ? "bg-amber-600 dark:bg-gold-dark text-white dark:text-gold-light shadow-md"
                        : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                    }`}
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Mis Notas ({Object.keys(verseNotes).length})</span>
                  </button>
                </div>
              </div>

              {/* VIEW 1: FAVORITES TAB */}
              {bookmarksActiveSubTab === "favoritos" && (
                <div>
                  {bookmarkedVerses.length === 0 ? (
                    /* Empty state */
                    <div className={`p-12 text-center rounded-3xl border max-w-lg mx-auto ${
                      darkMode ? "bg-dark-panel border-dark-border" : "bg-white border-amber-100 shadow-sm"
                    }`}>
                      <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
                        <Bookmark className="w-8 h-8 opacity-70" />
                      </div>
                      <h3 className={`text-lg font-bold font-serif ${darkMode ? "text-gold-light" : "text-stone-850"}`}>
                        Sin Marcadores Guardados
                      </h3>
                      <p className="text-sm text-stone-500 dark:text-stone-400 mt-2 font-serif max-w-xs mx-auto leading-relaxed">
                        Mientras lees las Escrituras en la pestaña de Lectura, haz clic en el botón de marcador de cualquier versículo para agregarlo aquí.
                      </p>
                      <button
                        onClick={() => {
                          setActiveTab("lectura");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`mt-6 px-6 py-3 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                          darkMode
                            ? "bg-gold-dark border-gold-light/40 text-gold-light hover:bg-[#1a1409]"
                            : "bg-amber-600 border-amber-700 text-white hover:bg-amber-700 shadow-sm"
                        }`}
                      >
                        Ir a la Lectura
                      </button>
                    </div>
                  ) : (
                    /* Bookmarks list */
                    <div className="space-y-4 max-w-3xl mx-auto">
                      <div className="flex justify-between items-center text-xs font-mono text-stone-500 dark:text-stone-400 border-b dark:border-dark-border pb-2">
                        <span>{bookmarkedVerses.length} VERSÍCULO(S) GUARDADO(S)</span>
                        <button
                          onClick={() => {
                            if (confirm("¿Estás seguro de que deseas borrar todos tus marcadores?")) {
                              setBookmarkedVerses([]);
                            }
                          }}
                          className="text-red-500 hover:underline flex items-center gap-1 cursor-pointer font-sans font-semibold text-xs transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Borrar todo
                        </button>
                      </div>

                      <div className="grid gap-4">
                        {bookmarkedVerses.map((item) => (
                          <div
                            key={`${item.bookName}-${item.chapter}-${item.number}`}
                            className={`p-5 sm:p-6 rounded-2xl border transition-all ${
                              darkMode ? "bg-dark-panel border-dark-border hover:shadow-lg" : "bg-white border-amber-100/80 shadow-xs hover:shadow-sm"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-4 mb-3">
                              {/* Left context: Scripture reference */}
                              <button
                                onClick={() => jumpToVerse(item.bookName, item.chapter)}
                                className="text-left font-sans font-bold text-sm tracking-wide text-amber-600 dark:text-gold-light hover:underline flex items-center gap-2 group cursor-pointer"
                                title="Ir a este capítulo en la lectura"
                              >
                                <BookOpen className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                                <span>
                                  {item.bookName} {item.chapter}:{item.number}
                                </span>
                                <span className="text-[10px] font-mono font-medium tracking-normal text-stone-400 lowercase group-hover:translate-x-0.5 transition-transform inline-block">
                                  (ir a capítulo)
                                </span>
                              </button>

                              {/* Right context: action buttons */}
                              <div className="flex items-center gap-2">
                                {/* Speak verse button */}
                                <button
                                  onClick={() => {
                                    window.speechSynthesis.cancel();
                                    const utterance = new SpeechSynthesisUtterance(item.text);
                                    utterance.lang = "es-ES";
                                    utterance.rate = playbackRate;
                                    const voices = window.speechSynthesis.getVoices();
                                    const spanishVoice = voices.find(v => v.lang.toLowerCase().includes("es"));
                                    if (spanishVoice) utterance.voice = spanishVoice;
                                    window.speechSynthesis.speak(utterance);
                                  }}
                                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                                    darkMode
                                      ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                      : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                                  }`}
                                  title="Escuchar versículo"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>

                                {/* Copy button */}
                                <button
                                  onClick={() => handleCopyVerse(item.bookName, item.chapter, item.number, item.text)}
                                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                                    darkMode
                                      ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                      : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                                  }`}
                                  title="Copiar versículo"
                                >
                                  {copyFeedback === `${item.bookName} ${item.chapter}:${item.number}` ? (
                                    <Check className="w-4 h-4 text-green-500" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>

                                {/* Remove button */}
                                <button
                                  onClick={() => {
                                    setBookmarkedVerses(prev =>
                                      prev.filter(
                                        b => !(b.bookName === item.bookName && b.chapter === item.chapter && b.number === item.number)
                                      )
                                    );
                                  }}
                                  className={`p-2 rounded-lg transition-all cursor-pointer ${
                                    darkMode
                                      ? "text-stone-400 hover:text-rose-400 hover:bg-rose-950/20"
                                      : "text-stone-400 hover:text-red-700 hover:bg-red-50"
                                  }`}
                                  title="Quitar de favoritos"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Verse main text content block */}
                            <p
                              className="font-serif tracking-wide leading-relaxed"
                              style={{
                                fontSize: `${fontSize}px`,
                                color: darkMode ? "#FFE082" : "#1c1917"
                              }}
                            >
                              "{item.text}"
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Informative advice */}
                      <div className={`flex items-start gap-3 p-4 text-xs rounded-2xl transition-all border mt-4 ${
                        darkMode
                          ? "bg-gold-dark/10 border-gold-light/20 text-gold-light/95 shadow-md"
                          : "bg-amber-50/60 border-amber-200/50 text-amber-900"
                      }`}>
                        <Info className="w-5 h-5 shrink-0 text-amber-500" />
                        <p className="leading-relaxed font-serif">
                          Puedes hacer clic en cualquier referencia (ej: <span className="underline italic">Génesis 1:1</span>) para dirigirte inmediatamente al libro y capítulo correspondiente en la pestaña de lectura de las escrituras.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VIEW 2: STUDY NOTES TAB */}
              {bookmarksActiveSubTab === "notas" && (
                <div>
                  {Object.keys(verseNotes).length === 0 ? (
                    /* Empty state */
                    <div className={`p-12 text-center rounded-3xl border max-w-lg mx-auto ${
                      darkMode ? "bg-dark-panel border-dark-border" : "bg-white border-amber-100 shadow-sm"
                    }`}>
                      <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-500/20">
                        <Edit3 className="w-8 h-8 opacity-70" />
                      </div>
                      <h3 className={`text-lg font-bold font-serif ${darkMode ? "text-gold-light" : "text-stone-850"}`}>
                        Sin Notas Guardadas
                      </h3>
                      <p className="text-sm text-stone-500 dark:text-stone-400 mt-2 font-serif max-w-xs mx-auto leading-relaxed">
                        Crea notas haciendo clic en el icono de lápiz 📝 al lado de cualquier versículo durante tu lectura en la pestaña de Lectura. ¡Tus reflexiones personales aparecerán ordenadas aquí!
                      </p>
                      <button
                        onClick={() => {
                          setActiveTab("lectura");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`mt-6 px-6 py-3 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                          darkMode
                            ? "bg-gold-dark border-gold-light/40 text-gold-light hover:bg-[#1a1409]"
                            : "bg-amber-600 border-amber-700 text-white hover:bg-amber-700 shadow-sm"
                        }`}
                      >
                        Ir a la Lectura
                      </button>
                    </div>
                  ) : (
                    /* Notes list presentation */
                    <div className="space-y-4 max-w-3xl mx-auto">
                      <div className="flex justify-between items-center text-xs font-mono text-stone-500 dark:text-stone-400 border-b dark:border-dark-border pb-2">
                        <span>{Object.keys(verseNotes).length} NOTA(S) DE ESTUDIO REGISTRADA(S)</span>
                        <button
                          onClick={() => {
                            if (confirm("¿Estás absolutamente seguro de que deseas vaciar todas tus notas de estudio? No se podrán recuperar.")) {
                              setVerseNotes({});
                              localStorage.removeItem("rvr1960_verse_notes_data");
                            }
                          }}
                          className="text-red-500 hover:underline flex items-center gap-1 cursor-pointer font-sans font-semibold text-xs transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Borrar todas las notas
                        </button>
                      </div>

                      <div className="grid gap-4">
                        {Object.entries(verseNotes).map(([key, rawValue]) => {
                          // Parse Key format: "Genesis_1_1"
                          const rawParts = key.split("_");
                          const bName = rawParts[0]?.replace(/-/g, " ") || "";
                          const chNumber = parseInt(rawParts[1]) || 1;
                          const vNumber = parseInt(rawParts[2]) || 1;

                          return (
                            <div
                              key={key}
                              className={`p-5 sm:p-6 rounded-2xl border transition-all ${
                                darkMode ? "bg-dark-panel border-dark-border hover:shadow-lg" : "bg-white border-amber-100/80 shadow-xs hover:shadow-sm"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4 mb-3">
                                <button
                                  onClick={() => jumpToVerse(bName, chNumber)}
                                  className="text-left font-sans font-bold text-sm tracking-wide text-amber-600 dark:text-gold-light hover:underline flex items-center gap-2 group cursor-pointer"
                                  title="Ir a leer capítulo"
                                >
                                  <BookOpen className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                                  <span>
                                    {bName} {chNumber}:{vNumber}
                                  </span>
                                  <span className="text-[10px] font-mono font-medium tracking-normal text-stone-400 lowercase group-hover:translate-x-0.5 transition-transform inline-block">
                                    (ir a capítulo)
                                  </span>
                                </button>

                                <div className="flex items-center gap-2">
                                  {/* Edit existing note inside the notes panel list */}
                                  <button
                                    onClick={() => {
                                      setEditingNoteKey(key);
                                      setEditingNoteText(rawValue);
                                      setEditingNoteReference(`${bName} ${chNumber}:${vNumber}`);
                                    }}
                                    className={`p-2 rounded-lg transition-all cursor-pointer ${
                                      darkMode
                                        ? "text-stone-400 hover:text-gold-light hover:bg-[#1a1a1a]"
                                        : "text-stone-400 hover:text-amber-900 hover:bg-stone-100"
                                    }`}
                                    title="Modificar apunte"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>

                                  {/* Delete note inside this registry list */}
                                  <button
                                    onClick={() => deleteNote(key)}
                                    className={`p-2 rounded-lg transition-all cursor-pointer ${
                                      darkMode
                                        ? "text-stone-400 hover:text-rose-400 hover:bg-rose-950/20"
                                        : "text-stone-400 hover:text-red-700 hover:bg-red-50"
                                    }`}
                                    title="Borrar apunte"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Formatted scripture value citation block */}
                              <div className={`p-4 rounded-xl border leading-relaxed ${
                                darkMode
                                  ? "bg-dark-content border-dark-border text-gold-light"
                                  : "bg-[#fffdf8] border-[#ebdcb2]/40 text-stone-850"
                              }`}>
                                <p className="font-serif italic text-sm">
                                  "{rawValue}"
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Informative advice */}
                      <div className={`flex items-start gap-3 p-4 text-xs rounded-2xl transition-all border mt-4 ${
                        darkMode
                          ? "bg-gold-dark/10 border-gold-light/20 text-gold-light/95 shadow-md"
                          : "bg-amber-50/60 border-amber-200/50 text-amber-900"
                      }`}>
                        <Sparkles className="w-5 h-5 shrink-0 text-amber-500" />
                        <p className="leading-relaxed font-serif">
                          Todas tus notas y diarios de meditación se guardan automáticamente y se sincronizan de manera local y ultra-segura en el almacenamiento persistente de tu navegador.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER METADATA CONTROLS */}
      <footer
        id="app_footer"
        className={`mt-12 py-10 transition-colors border-t text-center space-y-3.5 ${
          darkMode ? "bg-dark-sidebar border-dark-border text-stone-450" : "bg-white border-amber-100 text-stone-400"
        }`}
      >
        <p className="font-serif italic text-sm" style={{ color: darkMode ? "#FFE082" : "#78716c" }}>
          "La hierba se seca, y la flor se cae; mas la palabra del Dios nuestro permanece para siempre."
        </p>
        <p className="text-[10px] uppercase font-bold tracking-[0.25em] font-mono">
          — Isaías 40:8 • Santa Biblia Reina Valera 1960
        </p>
        <p className={`text-[10px] ${darkMode ? "text-stone-600" : "text-stone-400"}`}>
          Desarrollado para estudio y memorización offline • Web App responsiva integrada.
        </p>
      </footer>

      {/* --- MODAL DEEstudio & EDITAR NOTA PERSONAL --- */}
      <AnimatePresence>
        {editingNoteKey !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className={`w-full max-w-lg rounded-3xl border p-6 shadow-2xl relative ${
                darkMode ? "bg-dark-panel border-dark-border" : "bg-white border-[#ebdcb2]"
              }`}
            >
              {/* Close Button */}
              <button
                onClick={() => setEditingNoteKey(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 dark:hover:bg-dark-bg transition-all cursor-pointer text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Icon header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center border border-amber-500/20">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-lg font-bold font-serif ${darkMode ? "text-gold-light" : "text-[#4b2f00]"}`}>
                    Nota de Estudio
                  </h3>
                  <p className="text-xs text-stone-500 font-mono tracking-wide uppercase">
                    {editingNoteReference}
                  </p>
                </div>
              </div>

              {/* Text area input text */}
              <div className="space-y-4">
                <label className="text-xs font-mono font-bold tracking-wider text-stone-500 dark:text-gold-light/60 block">
                  Escribe tus reflexiones, lección de vida o apuntes para este versículo:
                </label>
                
                <textarea
                  rows={5}
                  value={editingNoteText}
                  onChange={(e) => setEditingNoteText(e.target.value)}
                  placeholder="Escribe aquí tu estudio, oración o mensaje sobre la escritura..."
                  maxLength={1000}
                  className={`w-full p-4 rounded-xl border text-sm transition-all focus:outline-none font-serif ${
                    darkMode
                      ? "bg-dark-content border-dark-border text-gold-light placeholder-stone-600 focus:border-gold-light focus:ring-1 focus:ring-gold-light/20"
                      : "bg-stone-50 border-stone-250 text-stone-900 placeholder-stone-400 focus:border-amber-600 focus:ring-1 focus:ring-amber-600/20"
                  }`}
                />
                
                <div className="flex justify-between items-center text-xs text-stone-500 dark:text-stone-400 font-mono">
                  <span>Límite: {editingNoteText.length} / 1000 caracts</span>
                  {editingNoteText.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditingNoteText("")}
                      className="text-amber-600 hover:underline cursor-pointer font-bold"
                    >
                      Limpiar todo
                    </button>
                  )}
                </div>

                {/* Actions buttons */}
                <div className="flex gap-3 justify-end pt-3 border-t border-stone-100 dark:border-dark-border/40">
                  <button
                    onClick={() => setEditingNoteKey(null)}
                    className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                      darkMode
                        ? "bg-dark-content border border-dark-border text-stone-400 hover:text-white"
                        : "bg-stone-100 border border-stone-200 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={saveNote}
                    className={`px-6 py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all border cursor-pointer ${
                      darkMode
                        ? "bg-gold-dark border-gold-light/35 text-gold-light hover:bg-[#1a1409]"
                        : "bg-amber-600 border-amber-700 text-white hover:bg-amber-750 shadow-md"
                    }`}
                  >
                    Guardar Reflexión
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL DE EXPORTADOR DE IMAGEN (TARJETA SOCIAL) CON PREVIEW ACTIVO --- */}
      <AnimatePresence>
        {exportingVerse !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className={`w-full max-w-4xl rounded-3xl border p-6 sm:p-8 shadow-2xl relative my-8 ${
                darkMode ? "bg-dark-panel border-dark-border" : "bg-white border-[#ebdcb2]"
              }`}
            >
              {/* Close Button */}
              <button
                onClick={() => setExportingVerse(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 dark:hover:bg-dark-bg transition-all cursor-pointer text-stone-500"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* COLUMN 1: SIZING & CONTROLS CONFIGURATION (Left) */}
                <div className="lg:col-span-5 space-y-6">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-gold-light">
                      Creador de Tarjetas
                    </span>
                    <h3 className={`text-2xl font-bold font-serif ${darkMode ? "text-gold-light" : "text-amber-950"}`}>
                      Exportar Versículo
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Crea hermosas imágenes cuadradas (1080x1080) listas para compartir en tus redes sociales.
                    </p>
                  </div>

                  {/* Preset Background Gradients */}
                  <div className="space-y-2">
                    <label className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500 dark:text-stone-300">
                      1. Estilo de Fondo
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setExporterBgStyle("charcoal")}
                        className={`p-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
                          exporterBgStyle === "charcoal"
                            ? "bg-slate-900 border-amber-500 text-amber-500 shadow-sm"
                            : "bg-stone-900 border-stone-850 text-stone-400 hover:text-white"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-stone-800 border" />
                        Piedra Oscura
                      </button>
                      <button
                        onClick={() => setExporterBgStyle("sunset")}
                        className={`p-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
                          exporterBgStyle === "sunset"
                            ? "bg-amber-950/40 border-amber-500 text-amber-500 shadow-sm"
                            : "bg-stone-900 border-stone-850 text-stone-400 hover:text-white"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-r from-orange-600 to-amber-900" />
                        Ocaso Cálido
                      </button>
                      <button
                        onClick={() => setExporterBgStyle("gold")}
                        className={`p-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
                          exporterBgStyle === "gold"
                            ? "bg-yellow-950/40 border-amber-500 text-amber-500 shadow-sm"
                            : "bg-stone-900 border-stone-850 text-stone-400 hover:text-white"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-amber-700" />
                        Oro Celestial
                      </button>
                      <button
                        onClick={() => setExporterBgStyle("emerald")}
                        className={`p-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
                          exporterBgStyle === "emerald"
                            ? "bg-emerald-950/40 border-amber-500 text-amber-500 shadow-sm"
                            : "bg-stone-900 border-stone-850 text-stone-400 hover:text-white"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-emerald-800" />
                        Bosque Sagrado
                      </button>
                      <button
                        onClick={() => setExporterBgStyle("parchment")}
                        className={`col-span-2 p-2.5 rounded-xl border text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                          exporterBgStyle === "parchment"
                            ? "bg-[#fffcf7] border-amber-600 text-amber-900 shadow-sm"
                            : "bg-stone-100 border-stone-200 text-stone-600 hover:bg-stone-200"
                        }`}
                      >
                        <div className="w-3.5 h-3.5 rounded-full bg-[#f4ebd0] border border-stone-300" />
                        Pergamino Retro (Claro)
                      </button>
                    </div>
                  </div>

                  {/* Text alignment configuration */}
                  <div className="space-y-2">
                    <label className="text-xs font-mono font-bold uppercase tracking-wider text-stone-500 dark:text-stone-300">
                      2. Alineación de Texto
                    </label>
                    <div className="flex rounded-xl p-1 bg-stone-150 dark:bg-dark-bg border dark:border-dark-border gap-1">
                      {["left", "center", "right"].map((align) => (
                        <button
                          key={align}
                          onClick={() => setExporterAlign(align as "left" | "center" | "right")}
                          className={`flex-1 py-1.5 text-xs font-mono font-semibold rounded-lg transition-all cursor-pointer capitalize ${
                            exporterAlign === align
                              ? "bg-amber-600 dark:bg-gold-dark text-white dark:text-gold-light shadow-xs"
                              : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                          }`}
                        >
                          {align === "left" ? "izquierda" : align === "right" ? "derecha" : "centrado"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frame & Reference switches */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-stone-700 dark:text-stone-305">Borde de Oro</span>
                        <span className="text-[10px] text-stone-400">Rellena un elegante doble filet de marco</span>
                      </div>
                      <button
                        onClick={() => setExporterBorder(!exporterBorder)}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${
                          exporterBorder ? "bg-emerald-500" : "bg-stone-500"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white absolute top-0.75 transition-all ${
                          exporterBorder ? "left-6.25" : "left-0.75"
                        }`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-stone-700 dark:text-stone-305">Mostrar Referencia</span>
                        <span className="text-[10px] text-stone-400">Inserta la cita bibliográfica al pie</span>
                      </div>
                      <button
                        onClick={() => setExporterShowRef(!exporterShowRef)}
                        className={`w-12 h-6.5 rounded-full transition-all relative ${
                          exporterShowRef ? "bg-emerald-500" : "bg-stone-500"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full bg-white absolute top-0.75 transition-all ${
                          exporterShowRef ? "left-6.25" : "left-0.75"
                        }`} />
                      </button>
                    </div>
                  </div>

                  {/* Action trigger button */}
                  <button
                    onClick={() => downloadVerseImage(exportingVerse)}
                    className="w-full py-4 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-all border cursor-pointer bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white shadow-lg shadow-amber-600/10 flex items-center justify-center gap-2 mt-4"
                  >
                    <Download className="w-4 h-4 animate-bounce" />
                    Descargar Tarjeta Imagen
                  </button>
                </div>

                {/* COLUMN 2: CARD PREVIEWER CONTAINER (Right) */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center">
                  <span className="text-[10px] font-mono text-stone-400 uppercase tracking-widest mb-2 select-none">
                    VISTA PREVIA DE LA IMAGEN EN TIEMPO REAL:
                  </span>
                  
                  {/* The interactive live HTML card mockup simulating Canvas */}
                  <div
                    className={`w-full aspect-square max-w-[420px] rounded-2xl relative shadow-2xl flex flex-col justify-between p-8 text-center transition-all ${
                      exporterBgStyle === "charcoal"
                        ? "bg-[#1c1917] text-stone-50"
                        : exporterBgStyle === "sunset"
                        ? "bg-gradient-to-br from-[#a14b00] to-[#270e00] text-amber-50"
                        : exporterBgStyle === "gold"
                        ? "bg-gradient-to-br from-[#261d06] to-[#040301] text-amber-100"
                        : exporterBgStyle === "emerald"
                        ? "bg-gradient-to-br from-[#064e3b] to-[#022c22] text-green-50"
                        : "bg-[#fbf9f3] border text-stone-900 border-[#ebdcb2]"
                    }`}
                    style={{
                      borderWidth: exporterBorder ? "10px" : "1px",
                      borderColor: exporterBgStyle === "parchment" ? "#b25f00" : "#d9aa41"
                    }}
                  >
                    {/* Golden inner accent rule */}
                    {exporterBorder && (
                      <div
                        className="absolute inset-1.5 border pointer-events-none"
                        style={{ borderColor: exporterBgStyle === "parchment" ? "#ebdcb2" : "#926815" }}
                      />
                    )}

                    {/* App Stamp header */}
                    <div className={`text-[10px] font-mono tracking-widest font-bold pt-2 uppercase ${
                      exporterBgStyle === "parchment" ? "text-amber-900" : "text-amber-400/90"
                    }`}>
                      ✉ Santa Biblia ✉
                    </div>

                    {/* Main Verse content block flex-1 column representation */}
                    <div className="my-auto px-4 flex flex-col justify-center h-full">
                      <p
                        className={`font-serif italic leading-relaxed text-balance ${
                          exportingVerse.text.length > 250
                            ? "text-[13px] sm:text-[15px]" 
                            : exportingVerse.text.length > 150
                            ? "text-[16px] sm:text-[18px]" 
                            : "text-[19px] sm:text-[22px]"
                        }`}
                        style={{
                          textAlign: exporterAlign,
                          color: exporterBgStyle === "parchment" ? "#1c1917" : "#ffe082"
                        }}
                      >
                        “ {exportingVerse.text} ”
                      </p>
                    </div>

                    {/* Reference line */}
                    {exporterShowRef ? (
                      <div className={`font-serif font-bold text-center pb-2 ${
                        exporterBgStyle === "parchment" ? "text-amber-950" : "text-amber-200"
                      } ${
                        exportingVerse.text.length > 200 ? "text-sm" : "text-base"
                      }`}>
                        — {exportingVerse.bookName} {exportingVerse.chapter}:{exportingVerse.number}
                      </div>
                    ) : (
                      <div className="h-6" />
                    )}
                  </div>
                  
                  {/* Micro tip */}
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 text-center mt-3 font-serif italic max-w-sm leading-relaxed">
                    * La descarga es procesada en ultra-alta resolución (1080x1080px) usando renderización vectorial nativa.
                  </span>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- MODAL DE POPUP: VERSÍCULO DIARIO INSPIRACIONAL AL INICIAR --- */}
      <AnimatePresence>
        {showDailyPopup && dailyVerse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className={`w-full max-w-xl rounded-3xl border p-6 sm:p-8 shadow-2xl relative text-center space-y-6 ${
                darkMode ? "bg-dark-panel border-dark-border" : "bg-[#fffdf9] border-[#cbd5e1] shadow-xl"
              }`}
            >
              {/* Star sparkles decorations */}
              <div className="absolute top-6 left-6 text-amber-500 animate-pulse">
                <Sparkles className="w-5 h-5 opacity-40" />
              </div>
              <div className="absolute bottom-6 right-6 text-amber-500 animate-pulse">
                <Sparkles className="w-5 h-5 opacity-40" />
              </div>

              {/* Close Button top corner */}
              <button
                onClick={() => setShowDailyPopup(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 dark:hover:bg-dark-bg transition-all cursor-pointer text-stone-500"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Decorative graphic stamp */}
              <div className="w-16 h-16 bg-gradient-to-b from-amber-400 to-amber-600 rounded-full flex items-center justify-center mx-auto shadow-md">
                <BookOpen className="w-8 h-8 text-stone-900 stroke-[2.25]" />
              </div>

              {/* Header Titles */}
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-[0.3em] font-bold text-amber-600 dark:text-gold-light uppercase block animate-pulse">
                  Pan de Vida Diario
                </span>
                <h3 className={`text-2xl font-display font-medium tracking-normal ${
                  darkMode ? "text-gold-light text-shadow-gold" : "text-amber-950 font-bold"
                }`}>
                  Versículo del Día
                </h3>
                <div className="w-16 h-0.5 bg-amber-500/30 mx-auto mt-2" />
              </div>

              {/* Main Scriptural typography block */}
              <blockquote className={`font-serif tracking-wide leading-relaxed p-4 rounded-2xl ${
                darkMode ? "bg-dark-bg/60 text-[#FFE082]" : "bg-stone-50 text-stone-900 border border-stone-100"
              }`}>
                <p className="text-lg sm:text-xl italic">
                  “ {dailyVerse.text} ”
                </p>
                <cite className="font-sans font-bold text-sm uppercase tracking-wider block mt-4 text-amber-600 dark:text-amber-400 not-italic">
                  — {dailyVerse.book} {dailyVerse.chapter}:{dailyVerse.verse}
                </cite>
              </blockquote>

              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                Este versículo ha sido seleccionado especialmente bajo la fecha de hoy para guardarlo en tu meditación del día. ¿Te gustaría leer su contexto?
              </p>

              {/* Actions controls button footer */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center sm:px-6">
                
                {/* Context Reader Teleport */}
                <button
                  onClick={() => {
                    jumpToVerse(dailyVerse.book, dailyVerse.chapter);
                    setShowDailyPopup(false);
                  }}
                  className={`flex-1 py-3 px-5 rounded-xl font-mono text-xs font-bold uppercase transition-all tracking-wider border cursor-pointer ${
                    darkMode
                      ? "bg-gold-dark border-gold-light/40 text-gold-light hover:bg-[#1a1409]"
                      : "bg-amber-600 border-amber-700 text-white hover:bg-amber-700 shadow-md"
                  }`}
                >
                  📖 Leer Capítulo
                </button>

                {/* Bookmark trigger */}
                <button
                  onClick={() => {
                    // Turn daily verse structure into Verse object
                    const dummyVerse = { number: dailyVerse.verse, text: dailyVerse.text };
                    toggleBookmark(dailyVerse.book, dailyVerse.chapter, dummyVerse);
                    // Provide quick interactive notification alert
                    alert(`¡${dailyVerse.book} ${dailyVerse.chapter}:${dailyVerse.verse} guardado en tus Marcadores!`);
                  }}
                  className={`py-3 px-5 rounded-xl font-mono text-xs font-bold uppercase transition-all border cursor-pointer ${
                    isBookmarked(dailyVerse.book, dailyVerse.chapter, dailyVerse.verse)
                      ? "bg-emerald-950/20 border-emerald-500 text-emerald-400"
                      : darkMode
                      ? "bg-dark-content border-dark-border text-stone-300 hover:text-white"
                      : "bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  ♥ Guardar Marcador
                </button>

                {/* Close/Dismiss */}
                <button
                  onClick={() => setShowDailyPopup(false)}
                  className={`py-3 px-5 rounded-xl font-mono text-xs font-bold uppercase transition-all hover:bg-stone-200 border cursor-pointer ${
                    darkMode
                      ? "bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700"
                      : "bg-stone-100 border-stone-200 text-stone-500"
                  }`}
                >
                  Entendido
                </button>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- POPUP INTERACTIVO: ¡CORRECTO! / ¡BIEN! / ¡MUY BIEN! --- */}
      <AnimatePresence>
        {showPraisePopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className={`w-full max-w-sm rounded-[24px] border-4 p-8 text-center space-y-6 relative shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-[#FFD700]/60 ${
                darkMode ? "bg-[#14120e] text-stone-100" : "bg-[#fdfcf7] text-stone-900"
              }`}
            >
              {/* Decorative sparkles */}
              <div className="w-16 h-16 bg-[#FFD700]/10 text-[#FFD700] rounded-full flex items-center justify-center mx-auto border-2 border-[#FFD700]/30 animate-pulse">
                <Sparkles className="w-9 h-9" />
              </div>

              <div className="space-y-3">
                <h3 className="text-4xl font-display font-extrabold tracking-widest text-[#FFD700] drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)] animate-bounce">
                  {praiseText}
                </h3>
                <p className="text-sm text-stone-300 font-serif italic">
                  ¡Respuesta correcta! Gran conocimiento de las Escrituras.
                </p>
              </div>

              {/* Gold partition */}
              <div className="flex items-center justify-center gap-2">
                <div className="h-0.5 w-12 bg-gradient-to-r from-transparent to-[#FFD700]/60" />
                <span className="text-[#FFD700] text-xs">◆</span>
                <div className="h-0.5 w-12 bg-gradient-to-l from-transparent to-[#FFD700]/60" />
              </div>

              {/* 3D Gold tactile interactive button */}
              <button
                onClick={() => setShowPraisePopup(false)}
                className="w-full uppercase font-mono text-xs font-black tracking-widest py-3 px-6 rounded-xl bg-amber-600 hover:bg-amber-500 text-[#FFD700] border-[#FFD700]/30 border-b-4 border-r-2 border-b-amber-850 border-r-amber-700 hover:shadow-xl transition-all transform active:translate-y-[2px] active:border-b-2 cursor-pointer"
              >
                Continuar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- POPUP DE LOGRO PERFECTO CELOPÉDICO: FELICIDADES CONOCES MUCHO SOBRE LA PALABRA DE DIOS --- */}
      <AnimatePresence>
        {showPerfectPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 50 }}
              transition={{ type: "spring", damping: 20, stiffness: 150 }}
              className="w-full max-w-lg rounded-[32px] border-4 border-[#FFD700] bg-gradient-to-b from-[#181510] to-[#0a0907] p-8 sm:p-10 text-center relative shadow-[0_25px_60px_rgba(255,215,0,0.15)] space-y-8"
            >
              {/* Star sparkles decorations */}
              <div className="absolute top-6 left-6 text-[#FFD700] animate-bounce">
                <Award className="w-8 h-8" />
              </div>
              <div className="absolute bottom-6 right-6 text-[#FFD700] animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>

              {/* Sacred Trophy representation */}
              <div className="w-20 h-20 bg-gradient-to-b from-[#FFD700] to-[#B8860B] rounded-full flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(255,215,0,0.35)] border-4 border-[#FFF8DC]">
                <Award className="w-10 h-10 text-[#121212] stroke-[2.5]" />
              </div>

              {/* Gold typographic heading block */}
              <div className="space-y-4">
                <span className="text-[10px] font-mono font-bold tracking-[0.4em] text-[#FFD700] uppercase block animate-pulse">
                  ◆ REVELACIÓN DE LOGRO PERFECTO ◆
                </span>
                <h3 className="text-3xl sm:text-4xl font-display font-black leading-tight text-[#FFD700] drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)] font-extrabold uppercase select-none">
                  FELICIDADES CONOCES MUCHO SOBRE LA PALABRA DE DIOS
                </h3>
                <p className="text-xs sm:text-sm font-serif text-amber-200/80 italic leading-relaxed max-w-sm mx-auto">
                  “Tu palabra es una lámpara que guía mis pasos, y una luz que alumbra mi camino.” — Salmo 119:105
                </p>
              </div>

              {/* Accuracy stats card */}
              <div className="bg-[#12100d]/80 rounded-2xl p-4 border border-[#FFD700]/20">
                <div className="text-xs sm:text-sm text-stone-300 font-mono">
                  Índice de Aciertos Totales:
                </div>
                <div className="text-5xl font-mono font-black text-[#FFD700] mt-1.5 tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                  100%
                </div>
                <div className="text-[10px] text-amber-400 font-bold uppercase tracking-[0.2em] mt-1 font-mono">
                  ★ CONOCIMIENTO BÍBLICO DE PRECISIÓN ★
                </div>
              </div>

              {/* Confetti celebration message */}
              <p className="text-xs text-stone-400 select-none">
                Se han detonado 3 tiros de confetis de colores en celebración a tu sabiduría teológica.
              </p>

              {/* Tactile interaction button footer */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
                <button
                  onClick={() => triggerThreeConfettiBursts()}
                  className="px-6 py-3 font-mono text-xs font-black uppercase tracking-widest rounded-xl bg-orange-600 border-b-[#FFD700]/30 hover:bg-orange-500 text-[#FFD700] border-b-4 border-r-2 border-b-orange-850 border-r-orange-700 transition-all transform active:translate-y-[2px] active:border-b-2 shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FFD700]" />
                  <span>Detonar Confeti</span>
                </button>
                <button
                  onClick={() => setShowPerfectPopup(false)}
                  className="px-8 py-3 font-mono text-xs font-black uppercase tracking-widest rounded-xl bg-[#2e2411]/90 hover:bg-[#3d3119] text-[#FFD700] border border-[#FFD700]/30 transition-all hover:text-white cursor-pointer"
                >
                  Continuar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
