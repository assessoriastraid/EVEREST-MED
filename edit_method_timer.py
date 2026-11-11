import re

with open('src/components/StudyMethodView.tsx', 'r') as f:
    content = f.read()

# Replace timer logic
old_timer = """  // Timer State
  const stepTimes = [12, 6, 12, 12, 18]; // Time in minutes for each step
  const [timeLeft, setTimeLeft] = useState<number>(stepTimes[0] * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      // Could play a sound here
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  useEffect(() => {
    if (preselectedTopicId) {
      setSelectedTopicId(preselectedTopicId);
    }
  }, [preselectedTopicId]);

  useEffect(() => {
    // Reset timer when step changes and auto-start
    setTimeLeft(stepTimes[currentStep - 1] * 60);
    setIsTimerRunning(true);
  }, [currentStep]);"""

new_timer = """  // Timer State (General Session Timer - count UP)
  const [sessionTime, setSessionTime] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSessionTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  useEffect(() => {
    if (preselectedTopicId) {
      setSelectedTopicId(preselectedTopicId);
    }
  }, [preselectedTopicId]);

  useEffect(() => {
    // Just start the timer if it hasn't been started
    if (!isTimerRunning && sessionTime === 0) {
      setIsTimerRunning(true);
    }
  }, [currentStep]);"""

content = content.replace(old_timer, new_timer)

# Update JSX references
old_format = "const formatTime = (seconds: number) =>"
# It's there, no need to replace it. But I need to replace `timeLeft` to `sessionTime` inside JSX.
# And the timer display JSX
old_timer_jsx = """              <div className="flex flex-col items-end gap-2">
                {isTimerRunning && timeLeft === stepTimes[currentStep - 1] * 60 - 1 && (
                  <span className="text-[10px] text-emerald-400 font-bold animate-pulse">Timer iniciado: Etapa {currentStep}</span>
                )}
                {isTimerRunning && (
                  <span className="text-[10px] text-emerald-400 font-bold animate-pulse opacity-50">Timer rodando...</span>
                )}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className={`p-2 rounded-full ${isTimerRunning ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20'} transition-colors`}
                      title={isTimerRunning ? 'Pausar Timer' : 'Iniciar Timer'}
                    >
                      {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-500 fill-current" />}
                    </button>
                    <button
                      onClick={() => {
                        setIsTimerRunning(false);
                        setTimeLeft(stepTimes[currentStep - 1] * 60);
                      }}
                      className="p-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-neutral-400 transition-colors"
                      title="Reiniciar Timer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`text-2xl font-black px-4 py-2 rounded-xl border tabular-nums ${timeLeft < 60 ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' : 'bg-zinc-950 border-zinc-800 text-white'}`}>
                    {formatTime(timeLeft)}
                  </div>
                </div>
              </div>"""

new_timer_jsx = """              <div className="flex flex-col items-end gap-2">
                {isTimerRunning && (
                  <span className="text-[10px] text-emerald-400 font-bold animate-pulse opacity-50">Timer Geral da Sessão</span>
                )}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className={`p-2 rounded-full ${isTimerRunning ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20'} transition-colors`}
                      title={isTimerRunning ? 'Pausar Timer' : 'Iniciar Timer'}
                    >
                      {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-500 fill-current" />}
                    </button>
                    <button
                      onClick={() => {
                        setIsTimerRunning(false);
                        setSessionTime(0);
                      }}
                      className="p-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-neutral-400 transition-colors"
                      title="Zerar Timer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-2xl font-black px-4 py-2 rounded-xl border tabular-nums bg-zinc-950 border-zinc-800 text-emerald-400 font-mono">
                    {formatTime(sessionTime)}
                  </div>
                </div>
              </div>"""

content = content.replace(old_timer_jsx, new_timer_jsx)

with open('src/components/StudyMethodView.tsx', 'w') as f:
    f.write(content)
