import { useEffect, useRef, useState } from 'react'
import './App.css'

const keys = new Set()

const startCar = {
  x: 450,
  y: 610,
  angle: -Math.PI / 2,
  speed: 0,
  vx: 0,
  vy: 0,
}

const checkpoint = { x: 450, y: 117, w: 130, h: 16 }
const tireMarks = []

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function isOnTrack(x, y) {
  const outer = x > 72 && x < 828 && y > 64 && y < 656
  const inner = x > 272 && x < 628 && y > 242 && y < 478
  return outer && !inner
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function App() {
  const canvasRef = useRef(null)
  const carRef = useRef({ ...startCar })
  const scoreRef = useRef({ drift: 0, best: 0, laps: 0, checkpointArmed: true })
  const [hud, setHud] = useState({ drift: 0, best: 0, laps: 0 })
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase()
      keys.add(key)

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault()
      }

      if (key === 'r') {
        carRef.current = { ...startCar }
        scoreRef.current.drift = 0
        scoreRef.current.checkpointArmed = true
        setHud({
          drift: scoreRef.current.drift,
          best: scoreRef.current.best,
          laps: scoreRef.current.laps,
        })
      }

      if (key === 'p') {
        setPaused((value) => !value)
      }
    }

    const onKeyUp = (event) => {
      keys.delete(event.key.toLowerCase())
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let animationId = 0
    let lastTime = performance.now()
    let hudTimer = 0

    const drawTrack = () => {
      const gradient = ctx.createLinearGradient(0, 0, 900, 720)
      gradient.addColorStop(0, '#12392e')
      gradient.addColorStop(0.55, '#123027')
      gradient.addColorStop(1, '#0d211d')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 900, 720)

      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)'
      for (let x = 18; x < 900; x += 42) {
        for (let y = 22; y < 720; y += 38) {
          ctx.fillRect(x, y, 2, 8)
        }
      }

      ctx.fillStyle = '#1e242a'
      drawRoundRect(ctx, 72, 64, 756, 592, 58)

      ctx.fillStyle = '#142c27'
      drawRoundRect(ctx, 272, 242, 356, 236, 42)

      ctx.lineWidth = 12
      ctx.strokeStyle = '#d84a37'
      ctx.setLineDash([28, 22])
      ctx.strokeRect(92, 84, 716, 552)
      ctx.strokeRect(292, 262, 316, 196)

      ctx.lineWidth = 5
      ctx.strokeStyle = '#f6d45e'
      ctx.setLineDash([18, 18])
      ctx.strokeRect(155, 145, 590, 430)
      ctx.setLineDash([])

      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'
      ctx.strokeRect(108, 100, 684, 520)

      ctx.fillStyle = '#e9eef1'
      ctx.fillRect(checkpoint.x - checkpoint.w / 2, checkpoint.y, checkpoint.w, checkpoint.h)
      ctx.fillStyle = '#1c1f24'
      for (let i = 0; i < 8; i += 1) {
        ctx.fillRect(checkpoint.x - checkpoint.w / 2 + i * 16, checkpoint.y, 8, checkpoint.h)
      }

      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(72, 656, 756, 8)
      ctx.fillRect(72, 64, 756, 8)
      ctx.fillRect(72, 64, 8, 592)
      ctx.fillRect(820, 64, 8, 592)

      ctx.fillStyle = 'rgba(2, 5, 7, 0.28)'
      for (const mark of tireMarks) {
        ctx.save()
        ctx.translate(mark.x, mark.y)
        ctx.rotate(mark.angle)
        ctx.globalAlpha = mark.life
        ctx.fillRect(-2, -10, 4, 20)
        ctx.restore()
      }
    }

    const drawCar = (car, driftAmount) => {
      ctx.save()
      ctx.translate(car.x, car.y)
      ctx.rotate(car.angle)

      if (driftAmount > 0.95) {
        ctx.fillStyle = 'rgba(220,235,230,0.22)'
        ctx.fillRect(-19, 19, 7, 30)
        ctx.fillRect(12, 19, 7, 30)
      }

      ctx.fillStyle = 'rgba(0,0,0,0.28)'
      drawRoundRect(ctx, -20, -24, 40, 56, 10)
      ctx.translate(0, -3)

      ctx.fillStyle = '#f15b43'
      drawRoundRect(ctx, -16, -28, 32, 56, 8)
      ctx.fillStyle = '#ffcf58'
      drawRoundRect(ctx, -10, -22, 20, 12, 4)
      ctx.fillStyle = '#263442'
      drawRoundRect(ctx, -11, -4, 22, 18, 4)
      ctx.fillStyle = '#15191f'
      ctx.fillRect(-20, -18, 5, 13)
      ctx.fillRect(15, -18, 5, 13)
      ctx.fillRect(-20, 11, 5, 13)
      ctx.fillRect(15, 11, 5, 13)
      ctx.fillStyle = '#fff3dd'
      ctx.fillRect(-11, -26, 5, 8)
      ctx.fillRect(6, -26, 5, 8)
      ctx.fillStyle = '#a91f23'
      ctx.fillRect(-10, 23, 20, 4)

      ctx.restore()
    }

    const drawMinimapHint = () => {
      ctx.fillStyle = 'rgba(8, 13, 18, 0.66)'
      drawRoundRect(ctx, 26, 24, 220, 104, 10)
      ctx.fillStyle = '#dce9e6'
      ctx.font = '700 16px system-ui'
      ctx.fillText('Mini Drift', 46, 54)
      ctx.font = '12px system-ui'
      ctx.fillStyle = '#9fb3ad'
      ctx.fillText('WASD / arrows: drive', 46, 78)
      ctx.fillText('Space: soft drift brake', 46, 98)
      ctx.fillText('R: restart   P: pause', 46, 118)
    }

    const loop = (time) => {
      const delta = Math.min((time - lastTime) / 16.666, 2)
      lastTime = time

      const car = carRef.current
      const score = scoreRef.current

      if (!paused) {
        const forward = keys.has('w') || keys.has('arrowup')
        const backward = keys.has('s') || keys.has('arrowdown')
        const left = keys.has('a') || keys.has('arrowleft')
        const right = keys.has('d') || keys.has('arrowright')
        const handbrake = keys.has(' ')

        if (forward) car.speed += 0.14 * delta
        if (backward) car.speed -= 0.1 * delta

        car.speed *= handbrake ? 0.958 : 0.982
        car.speed = clamp(car.speed, -2.1, 4.15)

        const steering = (left ? -1 : 0) + (right ? 1 : 0)
        const turnPower = clamp(Math.abs(car.speed) / 3.3, 0.34, 1.08)
        const turnRate = handbrake ? 0.07 : 0.054
        car.angle += steering * turnRate * turnPower * delta

        if (steering !== 0 && Math.abs(car.speed) > 2.2) {
          car.speed *= handbrake ? 0.986 : 0.994
        }

        const forwardX = Math.sin(car.angle)
        const forwardY = -Math.cos(car.angle)
        const grip = handbrake ? 0.058 : 0.17

        car.vx += forwardX * car.speed * grip * delta
        car.vy += forwardY * car.speed * grip * delta
        car.vx *= handbrake ? 0.974 : 0.94
        car.vy *= handbrake ? 0.974 : 0.94

        const sideX = Math.cos(car.angle)
        const sideY = Math.sin(car.angle)
        const lateralSpeed = car.vx * sideX + car.vy * sideY
        const lateralCorrection = clamp((handbrake ? 0.045 : 0.16) * delta, 0, 0.28)
        car.vx -= sideX * lateralSpeed * lateralCorrection
        car.vy -= sideY * lateralSpeed * lateralCorrection

        const nextX = car.x + car.vx * delta
        const nextY = car.y + car.vy * delta

        if (isOnTrack(nextX, nextY)) {
          car.x = nextX
          car.y = nextY
        } else {
          car.vx *= -0.34
          car.vy *= -0.34
          car.speed *= 0.48
        }

        const sideways = Math.abs(car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle))
        const moving = Math.hypot(car.vx, car.vy)
        const driftAmount = sideways * moving

        if (driftAmount > 0.82 && moving > 1.1) {
          score.drift += Math.round(driftAmount * 0.22 * delta)
          score.best = Math.max(score.best, score.drift)
        }

        if (sideways > 0.72 && moving > 1.2) {
          tireMarks.push({
            x: car.x,
            y: car.y,
            angle: car.angle,
            life: clamp(sideways / 2.4, 0.12, 0.38),
          })
          if (tireMarks.length > 150) {
            tireMarks.shift()
          }
        }

        const crossedCheckpoint =
          car.x > checkpoint.x - checkpoint.w / 2 &&
          car.x < checkpoint.x + checkpoint.w / 2 &&
          car.y > checkpoint.y - 8 &&
          car.y < checkpoint.y + checkpoint.h + 16

        if (crossedCheckpoint && score.checkpointArmed) {
          score.laps += 1
          score.drift += 250
          score.best = Math.max(score.best, score.drift)
          score.checkpointArmed = false
        }

        if (car.y > 530) {
          score.checkpointArmed = true
        }
      }

      drawTrack()
      const sideways = Math.abs(car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle))
      drawCar(car, sideways)
      drawMinimapHint()

      if (paused) {
        ctx.fillStyle = 'rgba(4, 7, 10, 0.58)'
        ctx.fillRect(0, 0, 900, 720)
        ctx.fillStyle = '#ffffff'
        ctx.font = '800 48px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText('PAUSED', 450, 360)
        ctx.textAlign = 'left'
      }

      hudTimer += delta
      if (hudTimer > 8) {
        hudTimer = 0
        setHud({
          drift: score.drift,
          best: score.best,
          laps: score.laps,
        })
      }

      animationId = requestAnimationFrame(loop)
    }

    animationId = requestAnimationFrame(loop)

    return () => cancelAnimationFrame(animationId)
  }, [paused])

  return (
    <main className="game-shell">
      <section className="game-panel" aria-label="Mini Drift game">
        <div className="hud">
          <div>
            <span>Drift score</span>
            <strong>{hud.drift}</strong>
          </div>
          <div>
            <span>Best</span>
            <strong>{hud.best}</strong>
          </div>
          <div>
            <span>Laps</span>
            <strong>{hud.laps}</strong>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="game-canvas"
          width="900"
          height="720"
          aria-label="Top down drift racing track"
        />

        <div className="control-strip" aria-label="Game controls">
          <span>WASD / arrows</span>
          <span>Space drift</span>
          <span>R restart</span>
          <span>P pause</span>
        </div>
      </section>
    </main>
  )
}

export default App
