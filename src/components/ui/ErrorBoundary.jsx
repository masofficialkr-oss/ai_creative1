import { Component } from 'react'
import styles from './BootOverlay.module.css'

/**
 * Canvas / WebGL 런타임 에러를 잡아 HTML로 안내
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className={styles.errorPanel} role="alert">
          <h1>3D 씬을 불러오지 못했습니다</h1>
          <p>{this.state.error.message}</p>
          <p className={styles.hint}>
            `npm run dev`로 개발 서버를 실행했는지 확인해 주세요.
            index.html을 더블클릭(file://)하면 모듈/WASM이 로드되지 않습니다.
          </p>
        </div>
      )
    }

    return this.props.children
  }
}
