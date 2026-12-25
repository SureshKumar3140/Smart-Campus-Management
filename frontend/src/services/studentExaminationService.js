
import api from './api'

const studentExaminationService = {
  getMyExaminations: (params = {}) =>
    api.get('/student-examinations/me', { params })
}

export default studentExaminationService
