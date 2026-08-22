/**
 * 프롭/건축 레지스트리 (싱글톤)
 * worldLayout 또는 런타임 추가용
 */
class PropManager {
  constructor() {
    if (PropManager._instance) return PropManager._instance
    /** @type {Array<object>} */
    this.props = []
    PropManager._instance = this
  }

  static getInstance() {
    if (!PropManager._instance) PropManager._instance = new PropManager()
    return PropManager._instance
  }

  register(prop) {
    this.props.push(prop)
    return prop.id
  }

  registerMany(list) {
    list.forEach((p) => this.register(p))
  }

  getByType(type) {
    return this.props.filter((p) => p.type === type)
  }

  clear() {
    this.props = []
  }
}

PropManager._instance = null
export default PropManager
