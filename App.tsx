import React, { useState, useEffect } from 'react';
import { AppStep, Pillar, Variation, Course } from './types';
import { generatePillars, generateVariations, generateCourseStructure, generateModuleImage } from './services/geminiService';
import { Button } from './components/Button';
import ReactMarkdown from 'react-markdown';

// --- Icons ---
const SparkIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const ArrowLeftIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

// --- Components ---

function App() {
  const [step, setStep] = useState<AppStep>(AppStep.INPUT_TOPIC);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [topic, setTopic] = useState("");
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [selectedPillar, setSelectedPillar] = useState<Pillar | null>(null);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<Variation | null>(null);
  const [course, setCourse] = useState<Course | null>(null);

  // --- Handlers ---

  const handleTopicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await generatePillars(topic);
      setPillars(data);
      setStep(AppStep.SELECT_PILLAR);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePillarSelect = async (pillar: Pillar) => {
    setSelectedPillar(pillar);
    setLoading(true);
    setError(null);
    try {
      const data = await generateVariations(pillar.title);
      setVariations(data);
      setStep(AppStep.SELECT_VARIATION);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVariationSelect = async (variation: Variation) => {
    setSelectedVariation(variation);
    setLoading(true);
    setError(null);
    try {
      // 1. Generate text structure (Search Grounding included in service)
      const courseData = await generateCourseStructure(variation.title);
      setCourse(courseData);
      setStep(AppStep.VIEW_COURSE);

      // 2. Hydrate images individually to show them popping in
      const modulesWithImages = [...courseData.modules];
      
      // We trigger image generation for all modules in parallel
      const imagePromises = courseData.modules.map(async (mod, index) => {
        try {
          const imgUrl = await generateModuleImage(mod.imagePrompt + " high quality, educational style, 4k");
          return { index, imgUrl };
        } catch (e) {
            console.error(e);
            return { index, imgUrl: "" };
        }
      });

      // Update state as images resolve
      imagePromises.forEach(async (p) => {
        const { index, imgUrl } = await p;
        if (imgUrl) {
            setCourse(prev => {
                if(!prev) return null;
                const newModules = [...prev.modules];
                newModules[index] = { ...newModules[index], imageUrl: imgUrl };
                return { ...prev, modules: newModules };
            });
        }
      });

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToVariations = () => {
    setStep(AppStep.SELECT_VARIATION);
    setCourse(null);
  };

  const handleReset = () => {
    setStep(AppStep.INPUT_TOPIC);
    setTopic("");
    setPillars([]);
    setVariations([]);
    setCourse(null);
  };

  // --- Render Steps ---

  const renderInput = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-2xl mx-auto text-center px-4">
      <div className="mb-8 p-4 bg-indigo-50 rounded-full inline-block animate-bounce">
        <SparkIcon />
      </div>
      <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 tracking-tight">
        Convierte una idea en un <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Curso Completo</span>
      </h1>
      <p className="text-lg text-gray-600 mb-10 max-w-lg">
        Hola, soy tu mentor CursoAPP. Escribe un tema que te apasione y construiré contigo toda la estrategia de contenido.
      </p>
      <form onSubmit={handleTopicSubmit} className="w-full relative">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ej: Marketing Digital, Yoga para Principiantes, Finanzas..."
          className="w-full p-5 pl-6 pr-36 rounded-2xl border-2 border-gray-200 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 transition-all text-lg outline-none"
          disabled={loading}
        />
        <div className="absolute right-2 top-2 bottom-2">
            <Button type="submit" isLoading={loading} disabled={!topic.trim()}>
              Comenzar
            </Button>
        </div>
      </form>
    </div>
  );

  const renderPillars = () => (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
         <div>
            <h2 className="text-3xl font-bold text-gray-800">Paso 1: Elige un Pilar</h2>
            <p className="text-gray-500 mt-2">Hemos encontrado estas áreas clave para "{topic}". ¿En cuál nos enfocamos?</p>
         </div>
         <Button variant="ghost" onClick={handleReset}>Empezar de nuevo</Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pillars.map((pillar) => (
          <button
            key={pillar.id}
            onClick={() => handlePillarSelect(pillar)}
            disabled={loading}
            className="group relative bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:shadow-xl hover:border-indigo-300 transition-all text-left flex flex-col h-full"
          >
            <div className="text-indigo-600 mb-3 bg-indigo-50 w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xl group-hover:scale-110 transition-transform">
                {pillar.id}
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{pillar.title}</h3>
            <p className="text-gray-500 text-sm leading-relaxed">{pillar.description}</p>
          </button>
        ))}
      </div>
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600 mb-4"></div>
            <p className="text-xl font-medium text-gray-700 animate-pulse">Generando variaciones...</p>
        </div>
      )}
    </div>
  );

  const renderVariations = () => (
    <div className="max-w-6xl mx-auto px-4 py-8">
       <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
         <div>
            <div className="flex items-center gap-2 text-sm text-indigo-600 mb-2 font-semibold uppercase tracking-wider">
                <span onClick={() => setStep(AppStep.SELECT_PILLAR)} className="cursor-pointer hover:underline">Paso 1: {selectedPillar?.title}</span>
                <span>/</span>
                <span>Paso 2</span>
            </div>
            <h2 className="text-3xl font-bold text-gray-800">Elige tu Lección Específica</h2>
            <p className="text-gray-500 mt-2">Profundicemos en "{selectedPillar?.title}". Selecciona el ángulo que más te guste.</p>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {variations.map((v) => (
          <button
            key={v.id}
            onClick={() => handleVariationSelect(v)}
            disabled={loading}
            className="flex items-start p-6 bg-white border-l-4 border-transparent hover:border-indigo-500 shadow-sm hover:shadow-lg rounded-r-xl transition-all group text-left"
          >
             <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 mb-1">{v.title}</h3>
                <p className="text-gray-500 text-sm">{v.objective}</p>
             </div>
             <div className="opacity-0 group-hover:opacity-100 transition-opacity self-center ml-4 text-indigo-500">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
             </div>
          </button>
        ))}
      </div>
       {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-center p-4">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600 mb-4"></div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Creando tu Curso</h3>
            <p className="text-gray-600 max-w-md">Tu mentor está redactando el contenido, diseñando los tests y generando imágenes personalizadas con IA...</p>
        </div>
      )}
    </div>
  );

  const renderCourse = () => {
    if (!course) return null;
    return (
        <CourseViewer 
            course={course} 
            onBack={handleBackToVariations} 
            selectedVariationTitle={selectedVariation?.title || ''}
        />
    );
  };

  return (
    <div className="min-h-screen pb-10">
        {/* Header */}
        <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
                    <div className="bg-indigo-600 text-white p-1.5 rounded-lg">
                        <SparkIcon />
                    </div>
                    <span className="font-bold text-xl tracking-tight text-gray-900">CursoAPP</span>
                </div>
                <div className="text-sm text-gray-500 hidden md:block">
                    Tu mentor IA de estrategia educativa
                </div>
            </div>
        </header>

        <main>
            {error && (
                <div className="max-w-2xl mx-auto mt-4 p-4 bg-red-50 text-red-700 border border-red-200 rounded-lg flex items-center justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError(null)} className="font-bold hover:underline">X</button>
                </div>
            )}

            {step === AppStep.INPUT_TOPIC && renderInput()}
            {step === AppStep.SELECT_PILLAR && renderPillars()}
            {step === AppStep.SELECT_VARIATION && renderVariations()}
            {step === AppStep.VIEW_COURSE && renderCourse()}
        </main>
    </div>
  );
}

// --- Sub-component: Course Viewer ---

function CourseViewer({ course, onBack, selectedVariationTitle }: { course: Course, onBack: () => void, selectedVariationTitle: string }) {
    const [activeModuleIdx, setActiveModuleIdx] = useState(0);
    const [activeTab, setActiveTab] = useState<'content' | 'quiz'>('content');
    const [quizSelected, setQuizSelected] = useState<number | null>(null);
    const [quizSubmitted, setQuizSubmitted] = useState(false);

    const activeModule = course.modules[activeModuleIdx];

    // Reset quiz state when module changes
    useEffect(() => {
        setQuizSelected(null);
        setQuizSubmitted(false);
        setActiveTab('content');
    }, [activeModuleIdx]);

    const handleQuizSubmit = () => {
        setQuizSubmitted(true);
    };

    return (
        <div className="max-w-7xl mx-auto px-4 py-6 h-[calc(100vh-80px)]">
            <div className="flex flex-col h-full gap-6">
                
                {/* Course Header Bar */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100 shrink-0">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <button onClick={onBack} className="hover:text-indigo-600 flex items-center gap-1">
                                <ArrowLeftIcon /> Volver a variaciones
                            </button>
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 leading-tight">{course.title}</h1>
                    </div>
                    <div className="mt-4 md:mt-0 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full text-sm font-semibold border border-indigo-100">
                        {course.modules.length} Módulos
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
                    
                    {/* Sidebar Navigation */}
                    <aside className="lg:w-1/4 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-y-auto shrink-0 flex flex-col">
                        <div className="p-4 border-b border-gray-100 bg-gray-50">
                            <h3 className="font-bold text-gray-700 uppercase text-xs tracking-wider">Temario</h3>
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 space-y-2">
                            {course.modules.map((mod, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setActiveModuleIdx(idx)}
                                    className={`w-full text-left p-3 rounded-lg text-sm font-medium transition-all flex items-start gap-3 ${
                                        activeModuleIdx === idx 
                                        ? 'bg-indigo-600 text-white shadow-md' 
                                        : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                                >
                                    <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs ${activeModuleIdx === idx ? 'bg-white/20' : 'bg-gray-200 text-gray-500'}`}>
                                        {idx + 1}
                                    </span>
                                    <span className="leading-snug">{mod.title}</span>
                                </button>
                            ))}
                        </div>
                        <div className="p-4 border-t border-gray-100">
                             <Button variant="outline" className="w-full text-sm py-2" onClick={onBack}>
                                <ArrowLeftIcon /> Generar otro curso
                             </Button>
                        </div>
                    </aside>

                    {/* Module Content */}
                    <section className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden relative">
                        {/* Tabs */}
                        <div className="flex border-b border-gray-100">
                            <button 
                                onClick={() => setActiveTab('content')}
                                className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'content' ? `border-[${course.primaryColor || '#4F46E5'}] text-gray-900` : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                                style={{ borderColor: activeTab === 'content' ? (course.primaryColor || '#4F46E5') : 'transparent' }}
                            >
                                Lección
                            </button>
                            <button 
                                onClick={() => setActiveTab('quiz')}
                                className={`flex-1 py-4 text-sm font-bold text-center border-b-2 transition-colors ${activeTab === 'quiz' ? `border-[${course.primaryColor || '#4F46E5'}] text-gray-900` : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                                style={{ borderColor: activeTab === 'quiz' ? (course.primaryColor || '#4F46E5') : 'transparent' }}
                            >
                                Ejercicio Práctico
                            </button>
                        </div>

                        {/* Content Body */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                            {activeTab === 'content' ? (
                                <div className="space-y-6 max-w-3xl mx-auto animate-fadeIn">
                                    {/* Generated Image Header */}
                                    <div className="w-full h-48 md:h-64 rounded-xl bg-gray-100 overflow-hidden relative shadow-inner">
                                        {activeModule.imageUrl ? (
                                            <img src={activeModule.imageUrl} alt={activeModule.title} className="w-full h-full object-cover transition-opacity duration-500 opacity-100" />
                                        ) : (
                                            <div className="absolute inset-0 flex items-center justify-center flex-col gap-2 text-gray-400">
                                                <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-400 border-t-transparent"></div>
                                                <span className="text-xs">Generando imagen...</span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="prose prose-indigo max-w-none">
                                        <h2 className="text-3xl font-bold text-gray-800 mb-4">{activeModule.title}</h2>
                                        <ReactMarkdown 
                                            components={{
                                                h1: ({node, ...props}) => <h1 className="text-2xl font-bold mt-6 mb-4 text-indigo-900" {...props} />,
                                                h2: ({node, ...props}) => <h2 className="text-xl font-bold mt-5 mb-3 text-gray-800" {...props} />,
                                                ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-2 mb-4 text-gray-700" {...props} />,
                                                li: ({node, ...props}) => <li className="leading-relaxed" {...props} />,
                                                p: ({node, ...props}) => <p className="leading-relaxed mb-4 text-gray-600" {...props} />,
                                                strong: ({node, ...props}) => <strong className="font-semibold text-gray-900" {...props} />,
                                            }}
                                        >
                                            {activeModule.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            ) : (
                                <div className="max-w-2xl mx-auto mt-8 animate-fadeIn">
                                    <div className="bg-indigo-50 rounded-xl p-8 border border-indigo-100">
                                        <span className="text-xs font-bold text-indigo-500 uppercase tracking-wide">Pregunta de Repaso</span>
                                        <h3 className="text-xl font-bold text-gray-900 mt-2 mb-6">{activeModule.quiz.question}</h3>
                                        
                                        <div className="space-y-3">
                                            {activeModule.quiz.options.map((option, oIdx) => {
                                                let itemClass = "w-full p-4 rounded-lg border-2 text-left transition-all font-medium ";
                                                if (quizSubmitted) {
                                                    if (oIdx === activeModule.quiz.correctAnswerIndex) itemClass += "bg-green-100 border-green-500 text-green-800";
                                                    else if (quizSelected === oIdx) itemClass += "bg-red-100 border-red-500 text-red-800";
                                                    else itemClass += "bg-white border-transparent opacity-50";
                                                } else {
                                                    itemClass += quizSelected === oIdx 
                                                        ? "bg-indigo-600 border-indigo-600 text-white shadow-md" 
                                                        : "bg-white border-transparent hover:bg-gray-50 text-gray-700";
                                                }

                                                return (
                                                    <button
                                                        key={oIdx}
                                                        onClick={() => !quizSubmitted && setQuizSelected(oIdx)}
                                                        className={itemClass}
                                                        disabled={quizSubmitted}
                                                    >
                                                        {option}
                                                        {quizSubmitted && oIdx === activeModule.quiz.correctAnswerIndex && (
                                                            <span className="float-right font-bold">✓ Correcto</span>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>

                                        {!quizSubmitted ? (
                                            <Button 
                                                className="mt-6 w-full" 
                                                disabled={quizSelected === null}
                                                onClick={handleQuizSubmit}
                                            >
                                                Verificar Respuesta
                                            </Button>
                                        ) : (
                                            <div className="mt-6 p-4 bg-white rounded-lg border border-indigo-100">
                                                <h4 className="font-bold text-indigo-900 mb-1">Explicación:</h4>
                                                <p className="text-indigo-800 leading-relaxed text-sm">
                                                    {activeModule.quiz.explanation}
                                                </p>
                                                {activeModuleIdx < course.modules.length - 1 && (
                                                    <Button className="mt-4 w-full" onClick={() => setActiveModuleIdx(prev => prev + 1)}>
                                                        Siguiente Lección →
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

export default App;