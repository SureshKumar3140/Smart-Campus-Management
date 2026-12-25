
/*
  DSA 1: Linear Search
  Time Complexity: O(n)

  Searches students by:
  - First name and last name
  - Registration number
  - Email

  Also applies the selected department filter.
*/

export const linearSearchStudents = (
  students,
  searchTerm,
  selectedDepartment,
  programs
) => {
  const keyword = searchTerm.trim().toLowerCase()

  const programDepartmentMap = new Map(
    programs.map((program) => [
      program.program_id,
      program.department_id,
    ])
  )

  const results = []

  for (let i = 0; i < students.length; i++) {
    const student = students[i]

    const fullName =
      `${student.first_name || ''} ${student.last_name || ''}`.toLowerCase()

    const registrationNumber =
      (student.registration_number || '').toLowerCase()

    const email = (student.email || '').toLowerCase()

    const matchesSearch =
      keyword === '' ||
      fullName.includes(keyword) ||
      registrationNumber.includes(keyword) ||
      email.includes(keyword)

    const studentDepartment =
      programDepartmentMap.get(student.program_id)

    const matchesDepartment =
      selectedDepartment === 'All' ||
      studentDepartment === Number(selectedDepartment)

    if (matchesSearch && matchesDepartment) {
      results.push(student)
    }
  }

  return results
}


/*
  DSA 2: Merge Sort
  Time Complexity: O(n log n)
  Auxiliary Space: O(n)

  Supports sorting by:
  - Student name
  - Registration number
  - Admission date
*/

const compareStudents = (a, b, sortBy) => {
  let valueA
  let valueB

  if (sortBy === 'name') {
    valueA =
      `${a.first_name || ''} ${a.last_name || ''}`.trim()

    valueB =
      `${b.first_name || ''} ${b.last_name || ''}`.trim()

    return valueA.localeCompare(valueB, undefined, {
      sensitivity: 'base',
    })
  }

  if (sortBy === 'registration_number') {
    valueA = a.registration_number || ''
    valueB = b.registration_number || ''

    return valueA.localeCompare(valueB, undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  }

  if (sortBy === 'admission_date') {
    valueA = a.admission_date
      ? new Date(a.admission_date).getTime()
      : NaN

    valueB = b.admission_date
      ? new Date(b.admission_date).getTime()
      : NaN

    if (Number.isNaN(valueA) && Number.isNaN(valueB)) return 0
    if (Number.isNaN(valueA)) return 1
    if (Number.isNaN(valueB)) return -1

    return valueA - valueB
  }

  return 0
}

const merge = (left, right, compare) => {
  const result = []
  let i = 0
  let j = 0

  while (i < left.length && j < right.length) {
    if (compare(left[i], right[j]) <= 0) {
      result.push(left[i])
      i++
    } else {
      result.push(right[j])
      j++
    }
  }

  while (i < left.length) {
    result.push(left[i])
    i++
  }

  while (j < right.length) {
    result.push(right[j])
    j++
  }

  return result
}

export const mergeSortStudents = (
  students,
  sortBy = 'name',
  sortOrder = 'asc'
) => {
  if (students.length <= 1) {
    return [...students]
  }

  const middle = Math.floor(students.length / 2)

  const left = mergeSortStudents(
    students.slice(0, middle),
    sortBy,
    sortOrder
  )

  const right = mergeSortStudents(
    students.slice(middle),
    sortBy,
    sortOrder
  )

  const direction = sortOrder === 'asc' ? 1 : -1

  return merge(
    left,
    right,
    (a, b) => compareStudents(a, b, sortBy) * direction
  )
}


/*
  DSA 3: Hash Table
  Data Structure: JavaScript Map

  Key: Registration Number
  Value: Student Record

  Building the Hash Table: O(n)
  Average Lookup Time: O(1)
  Space Complexity: O(n)
*/

// Normalize registration numbers before storing/searching.
const normalizeRegistrationNumber = (registrationNumber) => {
  return String(registrationNumber || '')
    .trim()
    .toLowerCase()
}

// Build a Hash Table from student records.
export const buildStudentHashTable = (students) => {
  const studentHashTable = new Map()

  for (const student of students) {
    const key = normalizeRegistrationNumber(
      student.registration_number
    )

    if (key) {
      studentHashTable.set(key, student)
    }
  }

  return studentHashTable
}

// Search for a student using the Hash Table.
export const hashTableSearchStudent = (
  studentHashTable,
  registrationNumber
) => {
  const key = normalizeRegistrationNumber(registrationNumber)

  if (!key) {
    return null
  }

  return studentHashTable.get(key) || null
}
