"use client"

import { useState, useEffect, useCallback, useRef } from "react"

const PlayerCarSprite = ({ isJumping }: { isJumping: boolean }) => (
  <div
    className={`w-12 h-12 relative transition-all duration-200 ${isJumping ? "scale-125 -translate-y-6" : ""}`}
    style={{ imageRendering: "pixelated" }}
  >
    <img
      src="/sprites/player-car-topdown.jpg"
      alt="Player Car"
      className={`w-full h-full ${!isJumping ? "animate-pulse" : ""}`}
      style={{ imageRendering: "pixelated" }}
    />
  </div>
)

const RedEnemyCarSprite = () => (
  <div className="w-12 h-12 relative animate-pulse" style={{ imageRendering: "pixelated" }}>
    <img
      src="/sprites/red-enemy-topdown.jpg"
      alt="Red Enemy Car"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    />
  </div>
)

const BlueEnemyCarSprite = () => (
  <div className="w-12 h-12 relative animate-pulse" style={{ imageRendering: "pixelated" }}>
    <img
      src="/sprites/blue-enemy-topdown.jpg"
      alt="Blue Enemy Car"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    />
  </div>
)

const FuelSprite = () => (
  <div className="w-6 h-6 relative animate-bounce" style={{ imageRendering: "pixelated" }}>
    <img src="/sprites/fuel-item.jpg" alt="Fuel" className="w-full h-full" style={{ imageRendering: "pixelated" }} />
  </div>
)

const TrophySprite = ({ isCollected = false }: { isCollected?: boolean }) => (
  <div
    className={`w-16 h-16 relative ${isCollected ? "animate-spin scale-150" : "animate-bounce"}`}
    style={{ imageRendering: "pixelated" }}
  >
    <img
      src="/sprites/trophy-clear.jpg"
      alt="Trophy"
      className="w-full h-full"
      style={{ imageRendering: "pixelated" }}
    />
    {isCollected && <div className="absolute inset-0 bg-yellow-400 rounded-full animate-ping opacity-50"></div>}
  </div>
)

const ExplosionSprite = ({ frame }: { frame: number }) => (
  <div className="w-16 h-16 relative" style={{ imageRendering: "pixelated" }}>
    <div className="w-full h-full bg-orange-500 rounded-full animate-pulse opacity-80"></div>
    <div className="absolute inset-2 bg-red-500 rounded-full animate-ping"></div>
    <div className="absolute inset-4 bg-yellow-400 rounded-full"></div>
  </div>
)

interface EnemyCar {
  id: number
  lane: number
  y: number
  color: "red" | "blue"
  counted?: boolean
}

interface FuelItem {
  id: number
  lane: number
  y: number
}

interface Trophy {
  id: number
  lane: number
  y: number
}

const Page = () => {
  const [gameState, setGameState] = useState<
    "loading" | "nameInput" | "welcome" | "loveStory" | "playing" | "gameOver" | "victory" | "surprise"
  >("loading")
  const [playerName, setPlayerName] = useState("")
  const [isGameRunning, setIsGameRunning] = useState(false)
  const [enemyCars, setEnemyCars] = useState<EnemyCar[]>([])
  const [fuelItems, setFuelItems] = useState<FuelItem[]>([])
  const [trophy, setTrophy] = useState<Trophy | null>(null)
  const [playerLane, setPlayerLane] = useState(1)
  const [isJumping, setIsJumping] = useState(false)
  const [explosion, setExplosion] = useState<{ x: number; y: number; frame: number } | null>(null)
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [fuel, setFuel] = useState(100)
  const [highScore, setHighScore] = useState(0)
  const [obstaclesPassed, setObstaclesPassed] = useState(0)
  const [jumpCooldown, setJumpCooldown] = useState(false)
  const [gameSpeed, setGameSpeed] = useState(2)
  const [difficulty, setDifficulty] = useState(1)
  const [enemySpawnRate, setEnemySpawnRate] = useState(0.02)
  const [roadOffset, setRoadOffset] = useState(0)
  const [trophyCollected, setTrophyCollected] = useState(false)

  const gameLoopRef = useRef<number>()
  const lastTimeRef = useRef<number>(0)

  useEffect(() => {
    const savedHighScore = localStorage.getItem("carRaceHighScore")
    if (savedHighScore) {
      setHighScore(Number.parseInt(savedHighScore))
    }

    setTimeout(() => {
      setGameState("nameInput")
    }, 1500)
  }, [])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!isGameRunning) return

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault()
          setPlayerLane((prev) => Math.max(0, prev - 1))
          break
        case "ArrowRight":
          e.preventDefault()
          setPlayerLane((prev) => Math.min(2, prev + 1))
          break
        case " ":
          e.preventDefault()
          jump()
          break
      }
    }

    window.addEventListener("keydown", handleKeyPress)
    return () => window.removeEventListener("keydown", handleKeyPress)
  }, [isGameRunning])

  const jump = useCallback(() => {
    if (jumpCooldown || !isGameRunning) return

    setIsJumping(true)
    setJumpCooldown(true)

    setTimeout(() => {
      setIsJumping(false)
    }, 800)

    setTimeout(() => {
      setJumpCooldown(false)
    }, 1200)
  }, [jumpCooldown, isGameRunning])

  const handleTouchStart = useCallback(
    (zone: "left" | "center" | "right") => {
      if (!isGameRunning) return

      switch (zone) {
        case "left":
          setPlayerLane((prev) => Math.max(0, prev - 1))
          break
        case "right":
          setPlayerLane((prev) => Math.min(2, prev + 1))
          break
        case "center":
          jump()
          break
      }
    },
    [isGameRunning, jump],
  )

  useEffect(() => {
    if (!isGameRunning) return

    const gameLoop = (currentTime: number) => {
      const deltaTime = currentTime - lastTimeRef.current

      // Target 60 FPS (16.67ms per frame)
      if (deltaTime >= 16.67) {
        lastTimeRef.current = currentTime

        setRoadOffset((prev) => (prev + gameSpeed * 4) % 100)

        const newDifficulty = Math.floor(obstaclesPassed / 5) + 1
        if (newDifficulty !== difficulty) {
          setDifficulty(newDifficulty)
          setGameSpeed((prev) => Math.min(6, prev + 0.4))
          setEnemySpawnRate((prev) => Math.min(0.1, prev + 0.015))
          setLevel(newDifficulty)
        }

        setEnemyCars((prev) => {
          const movedCars = prev.map((car) => ({ ...car, y: car.y + gameSpeed * 1.2 }))

          const newlyPassedCars = movedCars.filter((car) => car.y > 95 && !car.counted)

          if (newlyPassedCars.length > 0) {
            setObstaclesPassed((prevObstacles) => prevObstacles + newlyPassedCars.length)
          }

          const updatedCars = movedCars.map((car) => (car.y > 95 ? { ...car, counted: true } : car))

          return updatedCars.filter((car) => car.y < 110)
        })

        setFuelItems((prev) =>
          prev.map((item) => ({ ...item, y: item.y + gameSpeed * 1.2 })).filter((item) => item.y < 100),
        )

        if (trophy) {
          setTrophy((prev) => (prev ? { ...prev, y: prev.y + gameSpeed * 1.2 } : null))
        }

        if (obstaclesPassed < 50 && Math.random() < enemySpawnRate) {
          const newCar: EnemyCar = {
            id: Date.now() + Math.random(),
            lane: Math.floor(Math.random() * 3),
            y: -10,
            color: Math.random() > 0.5 ? "red" : "blue",
          }
          setEnemyCars((prev) => [...prev, newCar])
        }

        if (obstaclesPassed >= 50 && !trophy) {
          const newTrophy: Trophy = {
            id: Date.now(),
            lane: 1, // Center lane
            y: -10,
          }
          setTrophy(newTrophy)
        }

        if (Math.random() < 0.004) {
          const newFuel: FuelItem = {
            id: Date.now() + Math.random(),
            lane: Math.floor(Math.random() * 3),
            y: -10,
          }
          setFuelItems((prev) => [...prev, newFuel])
        }

        setFuel((prev) => Math.max(0, prev - (0.02 + difficulty * 0.01)))

        setScore((prev) => prev + difficulty * 2)
      }

      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop)

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [isGameRunning, gameSpeed, difficulty, obstaclesPassed, enemySpawnRate, trophy, handleTouchStart])

  useEffect(() => {
    if (!isGameRunning) return

    const collision = enemyCars.some((car) => {
      const isInSameLane = car.lane === playerLane
      const isInCollisionZone = car.y > 75 && car.y < 90
      const canJumpOver = isJumping && car.y > 70 && car.y < 95

      return isInSameLane && isInCollisionZone && !canJumpOver
    })

    if (collision) {
      const collisionCar = enemyCars.find((car) => car.lane === playerLane && car.y > 75 && car.y < 90 && !isJumping)

      if (collisionCar) {
        setExplosion({ x: 25 + playerLane * 25, y: 80, frame: 0 })
        setTimeout(() => setExplosion(null), 1000)
      }

      setIsGameRunning(false)
      setGameState("gameOver")

      if (score > highScore) {
        setHighScore(score)
        localStorage.setItem("carRaceHighScore", score.toString())
      }
      return
    }

    const fuelCollision = fuelItems.find((item) => item.lane === playerLane && item.y > 75 && item.y < 85)

    if (fuelCollision) {
      setFuelItems((prev) => prev.filter((item) => item.id !== fuelCollision.id))
      setFuel((prev) => Math.min(100, prev + 25))
    }

    const trophyCollision = trophy && trophy.lane === playerLane && trophy.y > 75 && trophy.y < 90

    if (trophyCollision) {
      setTrophyCollected(true)
      setTimeout(() => {
        setIsGameRunning(false)
        setGameState("victory")
        if (score > highScore) {
          setHighScore(score)
          localStorage.setItem("carRaceHighScore", score.toString())
        }
      }, 800)
    }

    if (fuel <= 0) {
      setIsGameRunning(false)
      setGameState("gameOver")
    }
  }, [enemyCars, fuelItems, trophy, playerLane, isJumping, isGameRunning, score, highScore, fuel, obstaclesPassed])

  const startGame = () => {
    setIsGameRunning(true)
    setGameState("playing")
    setScore(0)
    setLevel(1)
    setFuel(100)
    setObstaclesPassed(0)
    setEnemyCars([])
    setFuelItems([])
    setPlayerLane(1)
    setGameSpeed(2)
    setDifficulty(1)
    setEnemySpawnRate(0.02)
    setTrophy(null)
  }

  const restartGame = () => {
    setIsGameRunning(true)
    setGameState("playing")
    setScore(0)
    setLevel(1)
    setFuel(100)
    setObstaclesPassed(0)
    setEnemyCars([])
    setFuelItems([])
    setPlayerLane(1)
    setGameSpeed(2)
    setDifficulty(1)
    setEnemySpawnRate(0.02)
    setTrophy(null)
    setTrophyCollected(false)
  }

  const resetGame = () => {
    setIsGameRunning(false)
    setGameState("welcome")
    setScore(0)
    setLevel(1)
    setFuel(100)
    setObstaclesPassed(0)
    setEnemyCars([])
    setFuelItems([])
    setPlayerLane(1)
    setExplosion(null)
    setDifficulty(1)
    setEnemySpawnRate(0.02)
    setTrophy(null)
  }

  if (gameState === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center elegant-fade">
        <div className="text-center space-y-8">
          <div className="w-16 h-16 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin mx-auto"></div>
          <h1 className="text-5xl font-light text-foreground tracking-[0.2em] font-serif">CARRITOS</h1>
          <div className="flex justify-center space-x-2">
            <div className="w-2 h-2 bg-foreground/60 rounded-full minimal-pulse"></div>
            <div
              className="w-2 h-2 bg-foreground/60 rounded-full minimal-pulse"
              style={{ animationDelay: "0.3s" }}
            ></div>
            <div
              className="w-2 h-2 bg-foreground/60 rounded-full minimal-pulse"
              style={{ animationDelay: "0.6s" }}
            ></div>
          </div>
        </div>
      </div>
    )
  }

  if (gameState === "nameInput") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
        <div className="bg-card border border-border rounded-lg p-12 text-center max-w-lg w-full space-y-8">
          <h1 className="text-4xl font-light text-foreground tracking-[0.15em] font-serif">CARRITOS</h1>
          <div className="space-y-6">
            <p className="text-muted-foreground font-light tracking-wide">Ingresa tu nombre</p>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full p-4 rounded-lg bg-input text-foreground placeholder-muted-foreground border border-border font-light tracking-wide focus:border-accent focus:outline-none transition-colors"
              placeholder="Tu nombre..."
              maxLength={15}
            />
            <button
              onClick={() => playerName.trim() && setGameState("welcome")}
              disabled={!playerName.trim()}
              className="w-full bg-primary text-primary-foreground py-4 rounded-lg font-light tracking-wide disabled:opacity-30 disabled:cursor-not-allowed hover:bg-primary/90 transition-all"
            >
              CONTINUAR
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (gameState === "welcome") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
        <div className="bg-card border border-border rounded-lg p-12 text-center max-w-lg w-full space-y-8">
          <h1 className="text-3xl font-light text-foreground tracking-wide font-serif">
            HOLA {playerName.toUpperCase()}
          </h1>
          <div className="text-muted-foreground space-y-4 font-light">
            <p className="tracking-wide">← → MOVER</p>
            <p className="tracking-wide">ESPACIO SALTAR</p>
            <p className="tracking-wide">⛽ RECOGER COMBUSTIBLE</p>
            <p className="text-accent font-medium tracking-wide">SUPERAR 50 OBSTÁCULOS</p>
          </div>
          <div className="space-y-4">
            <button
              onClick={() => setGameState("loveStory")}
              className="w-full bg-primary text-primary-foreground py-4 rounded-lg font-light tracking-wide hover:bg-primary/90 transition-all"
            >
              CONTINUAR
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (gameState === "loveStory") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
        <div className="bg-card border border-border rounded-lg p-12 text-center max-w-2xl w-full space-y-8">
          <h1 className="text-4xl font-light text-accent tracking-wide font-serif">Una Historia de Amor</h1>
          <div className="text-foreground space-y-6 font-light leading-relaxed text-left">
            <p className="text-lg">Querido {playerName},</p>
            <p>
              Este pequeño juego es más que solo diversión... es una metáfora de nuestro amor. Cada obstáculo que
              superes representa los desafíos que hemos enfrentado juntos.
            </p>
            <p>
              Así como en este juego necesitas combustible para continuar, nuestro amor es el combustible que me impulsa
              cada día. Tu determinación y tu sonrisa son mi motivación.
            </p>
            <p>
              Al final de este camino te espera una sorpresa especial, porque así como tú superas cada obstáculo con
              gracia, has superado todas las barreras de mi corazón.
            </p>
            <p className="text-accent font-medium">¿Estás listo para esta aventura de amor?</p>
          </div>
          <button
            onClick={startGame}
            className="w-full bg-accent text-accent-foreground py-4 rounded-lg font-light tracking-wide hover:bg-accent/90 transition-all"
          >
            COMENZAR LA AVENTURA
          </button>
        </div>
      </div>
    )
  }

  if (gameState === "playing") {
    return (
      <div className="min-h-screen bg-black flex flex-col md:flex-row">
        <div className="flex-1 relative overflow-hidden">
          <div className="md:hidden absolute inset-0 z-50 flex">
            {/* Left touch zone */}
            <div
              className="flex-1 h-full"
              onTouchStart={() => handleTouchStart("left")}
              style={{ touchAction: "manipulation" }}
            />
            {/* Center touch zone */}
            <div
              className="flex-1 h-full"
              onTouchStart={() => handleTouchStart("center")}
              style={{ touchAction: "manipulation" }}
            />
            {/* Right touch zone */}
            <div
              className="flex-1 h-full"
              onTouchStart={() => handleTouchStart("right")}
              style={{ touchAction: "manipulation" }}
            />
          </div>

          <div className="md:hidden absolute bottom-4 left-4 right-4 z-30">
            <div className="bg-black/60 backdrop-blur-sm rounded-lg p-2 text-white text-xs text-center">
              <p>Toca: IZQUIERDA ← | CENTRO (SALTO) | → DERECHA</p>
            </div>
          </div>

          {/* ... existing road and game elements ... */}
          <div
            className="absolute inset-0 bg-gray-700"
            style={{
              backgroundImage: `url('/images/road-texture.jpg')`,
              backgroundSize: "100% 200px",
              backgroundRepeat: "repeat-y",
              backgroundPosition: `0 ${roadOffset * 2}px`,
            }}
          >
            <div className="absolute left-0 top-0 w-8 md:w-16 h-full bg-gradient-to-b from-green-700 to-green-800"></div>
            <div className="absolute right-0 top-0 w-8 md:w-16 h-full bg-gradient-to-b from-green-700 to-green-800"></div>

            <div className="absolute left-8 right-8 md:left-16 md:right-16 top-0 h-full bg-gray-600/80">
              <div className="absolute left-1/3 top-0 w-1 h-full bg-white opacity-60"></div>
              <div className="absolute left-2/3 top-0 w-1 h-full bg-white opacity-60"></div>

              {[...Array(30)].map((_, i) => (
                <div
                  key={i}
                  className="absolute left-1/2 w-2 h-16 bg-white transform -translate-x-1/2"
                  style={{
                    top: `${(i * 6 + roadOffset * 2) % 100}%`,
                    opacity: 0.9,
                  }}
                ></div>
              ))}
            </div>
          </div>

          {/* ... existing enemy cars, fuel items ... */}
          {enemyCars.map((car) => (
            <div
              key={car.id}
              className="absolute z-10"
              style={{
                left: `${25 + car.lane * 25}%`,
                top: `${car.y}%`,
                transform: "translate3d(-50%, 0, 0)",
              }}
            >
              {car.color === "red" ? <RedEnemyCarSprite /> : <BlueEnemyCarSprite />}
            </div>
          ))}

          {fuelItems.map((item) => (
            <div
              key={item.id}
              className="absolute z-10"
              style={{
                left: `${25 + item.lane * 25}%`,
                top: `${item.y}%`,
                transform: "translate3d(-50%, 0, 0)",
              }}
            >
              <FuelSprite />
            </div>
          ))}

          {trophy && (
            <div
              className="absolute z-10"
              style={{
                left: `${25 + trophy.lane * 25}%`,
                top: `${trophy.y}%`,
                transform: "translate3d(-50%, 0, 0)",
              }}
            >
              <TrophySprite isCollected={trophyCollected} />
            </div>
          )}

          <div
            className="absolute z-15 transition-all duration-150 ease-out"
            style={{
              left: `${25 + playerLane * 25}%`,
              top: isJumping ? "65%" : "80%",
              transform: isJumping ? "translate3d(-50%, 0, 0) scale(1.3) rotateX(-15deg)" : "translate3d(-50%, 0, 0)",
            }}
          >
            <PlayerCarSprite isJumping={isJumping} />
          </div>

          {/* ... existing explosion and HUD ... */}
          {explosion && (
            <div
              className="absolute z-20"
              style={{
                left: `${explosion.x}%`,
                top: `${explosion.y}%`,
                transform: "translate3d(-50%, -50%, 0)",
              }}
            >
              <ExplosionSprite frame={explosion.frame} />
            </div>
          )}

          <div className="md:hidden absolute top-4 left-4 right-4 z-30">
            <div className="bg-black/80 backdrop-blur-sm rounded-lg p-3 text-white text-sm">
              <div className="flex justify-between items-center">
                <div className="flex space-x-4">
                  <span className="text-yellow-400">Score: {score.toLocaleString()}</span>
                  <span className="text-green-400">Obstáculos: {obstaclesPassed}/50</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-16 bg-red-900 rounded h-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-green-400 h-full rounded transition-all duration-300"
                      style={{ width: `${fuel}%` }}
                    ></div>
                  </div>
                  <span className="text-xs">{Math.round(fuel)}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ... existing desktop sidebar ... */}
        <div className="hidden md:block w-52 bg-black text-green-400 p-4 font-mono text-sm border-l border-gray-800">
          {/* ... existing sidebar content ... */}
          <div className="space-y-4">
            <div>
              <div className="text-yellow-400 font-bold mb-1">SCORE</div>
              <div className="bg-gray-900 border border-gray-700 p-3 rounded text-white">{score.toLocaleString()}</div>
            </div>

            <div>
              <div className="text-yellow-400 font-bold mb-1">LEVEL</div>
              <div className="bg-gray-900 border border-gray-700 p-3 rounded text-white">{level}</div>
            </div>

            <div>
              <div className="text-yellow-400 font-bold mb-1">FUEL</div>
              <div className="bg-gray-900 border border-gray-700 p-3 rounded">
                <div className="w-full bg-red-900 rounded h-3 mb-2">
                  <div
                    className="bg-gradient-to-r from-green-500 to-green-400 h-full rounded transition-all duration-300"
                    style={{ width: `${fuel}%` }}
                  ></div>
                </div>
                <div className="text-center text-white font-bold">{Math.round(fuel)}%</div>
              </div>
            </div>

            <div>
              <div className="text-yellow-400 font-bold mb-1">HIGH</div>
              <div className="bg-gray-900 border border-gray-700 p-3 rounded text-white">
                {highScore.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-yellow-400 font-bold mb-1">OBSTÁCULOS</div>
              <div className="bg-gray-900 border border-gray-700 p-3 rounded text-white font-bold">
                {obstaclesPassed}/50
              </div>
            </div>

            <div>
              <div className="text-yellow-400 font-bold mb-1">SALTO</div>
              <div
                className={`bg-gray-900 border border-gray-700 p-3 rounded font-bold ${jumpCooldown ? "text-red-400" : "text-green-400"}`}
              >
                {jumpCooldown ? "COOLDOWN" : "LISTO"}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (gameState === "gameOver") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
        <div className="bg-card border border-destructive/20 rounded-lg p-12 text-center max-w-lg w-full space-y-8">
          <h1 className="text-4xl font-light text-destructive tracking-wide font-serif">GAME OVER</h1>
          <p className="text-muted-foreground font-light leading-relaxed">Tu puedes mi amor, no te des por vencido</p>
          <div className="text-foreground space-y-2 font-light">
            <p>SCORE: {score.toLocaleString()}</p>
            <p>OBSTÁCULOS: {obstaclesPassed}/50</p>
            <p>NIVEL: {level}</p>
          </div>
          <button
            onClick={restartGame}
            className="w-full bg-primary text-primary-foreground py-4 rounded-lg font-light tracking-wide hover:bg-primary/90 transition-all"
          >
            REINTENTAR
          </button>
        </div>
      </div>
    )
  }

  if (gameState === "victory") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
        <div className="bg-card border border-accent/20 rounded-lg p-12 text-center max-w-lg w-full space-y-8">
          <div className="space-y-4">
            <TrophySprite />
            <h1 className="text-4xl font-light text-accent tracking-wide font-serif">¡FELICIDADES!</h1>
          </div>
          <p className="text-foreground font-light">¡Has superado todos los obstáculos {playerName}!</p>
          <div className="text-accent space-y-2 font-light">
            <p>Score Final: {score.toLocaleString()}</p>
            <p>¡Nuevo Record!</p>
          </div>
          <div className="space-y-4">
            <button
              onClick={() => setGameState("surprise")}
              className="w-full bg-accent text-accent-foreground py-4 rounded-lg font-light tracking-wide hover:bg-accent/90 transition-all"
            >
              VER MI SORPRESA ❤️
            </button>
            <button
              onClick={resetGame}
              className="w-full bg-secondary text-secondary-foreground py-3 rounded-lg font-light tracking-wide hover:bg-secondary/90 transition-all"
            >
              JUGAR DE NUEVO
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8 elegant-fade">
      <div className="bg-card border border-border rounded-lg p-12 text-center max-w-3xl w-full space-y-8">
        <h1 className="text-5xl font-light text-accent tracking-wide font-serif">💕 Tu Sorpresa Especial 💕</h1>

        <div className="bg-muted/20 rounded-lg p-8 space-y-6">
          <h2 className="text-3xl font-light text-foreground font-serif">Carta de Amor</h2>
          <div className="text-muted-foreground leading-relaxed font-light text-left space-y-4">
            <p>Querido/a {playerName},</p>
            <p>
              Así como superaste todos los obstáculos en este juego, juntos podemos superar cualquier desafío que se
              presente en nuestro camino. Tu determinación y perseverancia me inspiran cada día.
            </p>
            <p>
              Este pequeño juego es solo una muestra de lo especial que eres para mí. Cada nivel que completaste
              representa un momento hermoso que hemos compartido.
            </p>
            <p>Te amo más que a todos los carritos del mundo 🚗💕</p>
            <p className="text-accent font-medium">
              Con todo mi amor,
              <br />
              Tu persona especial ❤️
            </p>
          </div>
        </div>

        <div className="bg-muted/20 rounded-lg p-8">
          <p className="text-muted-foreground mb-4 font-light">🎥 Espacio para tu video personalizado</p>
          <div className="bg-muted/40 rounded-lg h-48 flex items-center justify-center">
            <p className="text-muted-foreground font-light">Aquí puedes agregar tu video de amor personalizado</p>
          </div>
        </div>

        <button
          onClick={resetGame}
          className="bg-accent text-accent-foreground py-4 px-8 rounded-lg font-light tracking-wide hover:bg-accent/90 transition-all"
        >
          VOLVER AL INICIO
        </button>
      </div>
    </div>
  )
}

export default Page
