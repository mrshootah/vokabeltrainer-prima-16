import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Layers, 
  GraduationCap, 
  Sparkles, 
  ChevronRight, 
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  Volume2,
  Search
} from 'lucide-react';
import { AppState, Lesson, VocabularyItem } from './types';
import { initialLessons } from './constants';
import { GoogleGenAI } from "@google/genai";

// UI Components
const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden ${className}`}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = "" 
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'ghost',
  className?: string 
}) => {
  const variants = {
    primary: "bg-stone-800 text-white hover:bg-stone-700",
    secondary: "bg-stone-100 text-stone-800 hover:bg-stone-200 border border-stone-200",
    ghost: "bg-transparent text-stone-600 hover:bg-stone-50"
  };
  
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-2 rounded-xl font-medium transition-all active:scale-95 flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export default function App() {
  const [view, setView] = useState<AppState>('home');
  const [currentLesson] = useState<Lesson>(initialLessons[0]);
  const [searchQuery, setSearchQuery] = useState('');

  // Flashcard State
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // AI Assistant State
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const filteredVocab = useMemo(() => {
    return currentLesson.vocabulary.filter(v => 
      v.latin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.german.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [currentLesson, searchQuery]);

  const quizOptions = useMemo(() => {
    if (view !== 'quiz') return [];
    const current = currentLesson.vocabulary[quizIndex];
    const others = currentLesson.vocabulary
      .filter(v => v.latin !== current.latin)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    return [...others, current].sort(() => 0.5 - Math.random());
  }, [view, quizIndex, currentLesson]);

  const handleAiAsk = async () => {
    if (!aiInput.trim()) return;
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Du bist ein Latein-Experte. Erkläre kurz und verständlich: ${aiInput}`,
        config: {
          systemInstruction: "Antworte präzise auf Deutsch. Nutze Beispiele, wenn es um Grammatik geht."
        }
      });
      setAiResponse(response.text || "Keine Antwort erhalten.");
    } catch (error) {
      setAiResponse("Fehler bei der Anfrage an die KI.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setScore(0);
    setQuizFinished(false);
    setSelectedAnswer(null);
  };

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-8 md:py-12">
      {/* Header */}
      <header className="mb-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-block px-3 py-1 rounded-full bg-stone-100 text-stone-500 text-xs font-bold tracking-widest uppercase mb-4"
        >
          Latinum Interactive
        </motion.div>
        <h1 className="text-5xl md:text-6xl font-bold serif tracking-tight text-stone-900 mb-4">
          {view === 'home' ? 'Salve!' : currentLesson.title}
        </h1>
        <p className="text-stone-500 max-w-lg mx-auto">
          {view === 'home' 
            ? 'Deine interaktive Reise in die Welt der lateinischen Sprache beginnt hier.' 
            : currentLesson.description}
        </p>
      </header>

      {/* Navigation / Back Button */}
      {view !== 'home' && (
        <div className="mb-8">
          <Button variant="ghost" onClick={() => setView('home')}>
            <ArrowLeft size={18} /> Zurück zur Übersicht
          </Button>
        </div>
      )}

      <main>
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <MenuCard 
                icon={<BookOpen className="text-amber-600" />}
                title="Vokabelliste"
                description="Alle Wörter der Lektion im Überblick mit Grammatik-Hinweisen."
                onClick={() => setView('vocabulary')}
              />
              <MenuCard 
                icon={<Layers className="text-blue-600" />}
                title="Karteikarten"
                description="Trainiere dein Gedächtnis mit dem klassischen Karteikarten-System."
                onClick={() => setView('flashcards')}
              />
              <MenuCard 
                icon={<GraduationCap className="text-emerald-600" />}
                title="Quiz-Modus"
                description="Teste dein Wissen und sammle Punkte in der Lektion."
                onClick={() => setView('quiz')}
              />
              <MenuCard 
                icon={<Sparkles className="text-purple-600" />}
                title="KI-Assistent"
                description="Frage die KI nach Grammatik, Übersetzungen oder Eselsbrücken."
                onClick={() => setView('ai-assistant')}
              />
            </motion.div>
          )}

          {view === 'vocabulary' && (
            <motion.div 
              key="vocab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Suchen..." 
                  className="w-full pl-12 pr-4 py-3 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-200 bg-white"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="space-y-3">
                {filteredVocab.map((item, i) => (
                  <Card key={i} className="p-4 flex items-center justify-between group hover:border-stone-400 transition-colors">
                    <div>
                      <h3 className="text-xl font-bold serif text-stone-900">{item.latin}</h3>
                      <p className="text-stone-500 text-sm italic">{item.grammar}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-medium text-stone-800">{item.german}</p>
                      <p className="text-xs text-stone-400 mt-1">{item.example}</p>
                    </div>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'flashcards' && (
            <motion.div 
              key="flash"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center"
            >
              <div 
                className="w-full max-w-md aspect-[3/2] cursor-pointer perspective-1000"
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <motion.div 
                  className="relative w-full h-full transition-all duration-500 preserve-3d"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden bg-white rounded-3xl border-2 border-stone-200 shadow-xl flex flex-col items-center justify-center p-8 text-center">
                    <span className="text-stone-400 text-xs uppercase tracking-widest mb-4">Latein</span>
                    <h2 className="text-4xl md:text-5xl font-bold serif text-stone-900">{currentLesson.vocabulary[cardIndex].latin}</h2>
                    <p className="mt-4 text-stone-400 italic">{currentLesson.vocabulary[cardIndex].grammar}</p>
                    <div className="mt-8 text-stone-300"><Volume2 size={24} /></div>
                  </div>
                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden bg-stone-900 rounded-3xl border-2 border-stone-800 shadow-xl flex flex-col items-center justify-center p-8 text-center rotate-y-180">
                    <span className="text-stone-500 text-xs uppercase tracking-widest mb-4">Deutsch</span>
                    <h2 className="text-4xl md:text-5xl font-bold text-white">{currentLesson.vocabulary[cardIndex].german}</h2>
                    <p className="mt-6 text-stone-400 max-w-xs">{currentLesson.vocabulary[cardIndex].example}</p>
                  </div>
                </motion.div>
              </div>
              
              <div className="mt-12 flex items-center gap-8">
                <Button 
                  variant="secondary" 
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((prev) => (prev > 0 ? prev - 1 : currentLesson.vocabulary.length - 1));
                  }}
                >
                  Vorherige
                </Button>
                <span className="text-stone-500 font-mono">{cardIndex + 1} / {currentLesson.vocabulary.length}</span>
                <Button 
                  variant="primary" 
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((prev) => (prev < currentLesson.vocabulary.length - 1 ? prev + 1 : 0));
                  }}
                >
                  Nächste
                </Button>
              </div>
            </motion.div>
          )}

          {view === 'quiz' && (
            <motion.div 
              key="quiz"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-2xl mx-auto"
            >
              {!quizFinished ? (
                <div>
                  <div className="mb-8 flex justify-between items-end">
                    <div>
                      <span className="text-stone-400 text-xs uppercase tracking-widest">Frage {quizIndex + 1} von {currentLesson.vocabulary.length}</span>
                      <h2 className="text-3xl font-bold serif mt-2">Was bedeutet <span className="text-stone-900">"{currentLesson.vocabulary[quizIndex].latin}"</span>?</h2>
                    </div>
                    <div className="text-stone-900 font-bold text-xl">Score: {score}</div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {quizOptions.map((option, i) => (
                      <button
                        key={i}
                        disabled={selectedAnswer !== null}
                        onClick={() => {
                          setSelectedAnswer(option.german);
                          if (option.german === currentLesson.vocabulary[quizIndex].german) {
                            setScore(score + 1);
                          }
                          setTimeout(() => {
                            if (quizIndex < currentLesson.vocabulary.length - 1) {
                              setQuizIndex(quizIndex + 1);
                              setSelectedAnswer(null);
                            } else {
                              setQuizFinished(true);
                            }
                          }, 1000);
                        }}
                        className={`p-5 rounded-2xl text-left text-lg font-medium transition-all border-2 flex justify-between items-center
                          ${selectedAnswer === null ? 'bg-white border-stone-100 hover:border-stone-300 hover:bg-stone-50' : 
                            option.german === currentLesson.vocabulary[quizIndex].german ? 'bg-emerald-50 border-emerald-500 text-emerald-700' :
                            selectedAnswer === option.german ? 'bg-rose-50 border-rose-500 text-rose-700' : 'bg-white border-stone-100 opacity-50'}
                        `}
                      >
                        {option.german}
                        {selectedAnswer !== null && option.german === currentLesson.vocabulary[quizIndex].german && <CheckCircle2 className="text-emerald-500" />}
                        {selectedAnswer === option.german && option.german !== currentLesson.vocabulary[quizIndex].german && <XCircle className="text-rose-500" />}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <GraduationCap size={48} />
                  </div>
                  <h2 className="text-4xl font-bold serif mb-2">Geschafft!</h2>
                  <p className="text-stone-500 text-xl mb-8">Du hast {score} von {currentLesson.vocabulary.length} Punkten erreicht.</p>
                  <div className="flex justify-center gap-4">
                    <Button onClick={resetQuiz}><RefreshCcw size={18} /> Erneut versuchen</Button>
                    <Button variant="secondary" onClick={() => setView('home')}>Zur Übersicht</Button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === 'ai-assistant' && (
            <motion.div 
              key="ai"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-2xl mx-auto"
            >
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold serif">Latein KI-Assistent</h2>
                    <p className="text-stone-500 text-sm">Frage nach Grammatik, Übersetzungen oder Eselsbrücken.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <textarea 
                    placeholder="z.B. Erkläre mir die a-Konjugation oder gib mir einen Beispielsatz für 'amare'..."
                    className="w-full p-4 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-purple-200 min-h-[120px] resize-none"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                  />
                  <Button 
                    className="w-full py-4 bg-purple-600 hover:bg-purple-700"
                    onClick={handleAiAsk}
                    disabled={isAiLoading || !aiInput.trim()}
                  >
                    {isAiLoading ? 'KI denkt nach...' : 'KI fragen'}
                  </Button>
                </div>

                {aiResponse && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-8 p-5 bg-stone-50 rounded-xl border border-stone-100 text-stone-800 leading-relaxed"
                  >
                    <div className="text-xs font-bold text-purple-600 uppercase tracking-widest mb-2">Antwort</div>
                    <div className="whitespace-pre-wrap">{aiResponse}</div>
                  </motion.div>
                )}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-24 pt-8 border-t border-stone-200 text-center text-stone-400 text-sm">
        <p>&copy; 2026 Latinum Interactive. Lerne Latein mit System.</p>
      </footer>
    </div>
  );
}

function MenuCard({ icon, title, description, onClick }: { icon: React.ReactNode, title: string, description: string, onClick: () => void }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      onClick={onClick}
      className="group cursor-pointer"
    >
      <Card className="p-8 h-full flex flex-col items-start transition-all group-hover:border-stone-400 group-hover:shadow-md">
        <div className="p-3 bg-stone-50 rounded-2xl mb-6 group-hover:bg-stone-100 transition-colors">
          {React.cloneElement(icon as React.ReactElement, { size: 32 })}
        </div>
        <h3 className="text-2xl font-bold serif text-stone-900 mb-2">{title}</h3>
        <p className="text-stone-500 leading-relaxed">{description}</p>
        <div className="mt-auto pt-6 flex items-center text-stone-900 font-bold text-sm">
          Starten <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
        </div>
      </Card>
    </motion.div>
  );
}
