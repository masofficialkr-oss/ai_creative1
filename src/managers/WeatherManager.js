/**
 * 날씨 매니저 (싱글톤)
 * clear | cloudy | rain
 */
class WeatherManager {
  constructor() {
    if (WeatherManager._instance) return WeatherManager._instance
    this.weather = 'clear'
    this.listeners = new Set()
    WeatherManager._instance = this
  }

  static getInstance() {
    if (!WeatherManager._instance) WeatherManager._instance = new WeatherManager()
    return WeatherManager._instance
  }

  setWeather(weather) {
    this.weather = weather
    this.listeners.forEach((fn) => fn(weather))
  }

  cycle() {
    const order = ['clear', 'cloudy', 'rain']
    const next = order[(order.indexOf(this.weather) + 1) % order.length]
    this.setWeather(next)
    return next
  }

  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getFog() {
    if (this.weather === 'rain') return { color: '#6a7f90', near: 25, far: 90 }
    if (this.weather === 'cloudy') return { color: '#8aa4b5', near: 40, far: 130 }
    return { color: '#4fa3e0', near: 55, far: 160 }
  }

  getLabel() {
    if (this.weather === 'rain') return '비'
    if (this.weather === 'cloudy') return '흐림'
    return '맑음'
  }
}

WeatherManager._instance = null
export default WeatherManager
