
/*
 * Binary Min-Heap for Student Application Priority Queue.
 *
 * Priority:
 * 1. Earliest application_date first.
 * 2. Smaller application_id first when timestamps are equal.
 */

class MinHeap {
  constructor() {
    this.heap = []
  }

  getParentIndex(index) {
    return Math.floor((index - 1) / 2)
  }

  getLeftChildIndex(index) {
    return 2 * index + 1
  }

  getRightChildIndex(index) {
    return 2 * index + 2
  }

  compare(a, b) {
    const dateA = Date.parse(a.application_date)
    const dateB = Date.parse(b.application_date)

    const validA = Number.isFinite(dateA)
    const validB = Number.isFinite(dateB)

    // Applications with valid timestamps come first.
    if (validA && !validB) return -1
    if (!validA && validB) return 1

    // Earlier submission timestamp gets higher priority.
    if (validA && validB && dateA !== dateB) {
      return dateA - dateB
    }

    // Tie-breaker: smaller application ID first.
    return Number(a.application_id) - Number(b.application_id)
  }

  insert(application) {
    this.heap.push(application)
    this.heapifyUp(this.heap.length - 1)
  }

  heapifyUp(index) {
    while (index > 0) {
      const parentIndex = this.getParentIndex(index)

      if (
        this.compare(this.heap[index], this.heap[parentIndex]) >= 0
      ) {
        break
      }

      ;[this.heap[index], this.heap[parentIndex]] = [
        this.heap[parentIndex],
        this.heap[index],
      ]

      index = parentIndex
    }
  }

  extractMin() {
    if (this.heap.length === 0) {
      return null
    }

    if (this.heap.length === 1) {
      return this.heap.pop()
    }

    const min = this.heap[0]
    this.heap[0] = this.heap.pop()

    this.heapifyDown(0)

    return min
  }

  heapifyDown(index) {
    while (true) {
      let smallestIndex = index

      const leftIndex = this.getLeftChildIndex(index)
      const rightIndex = this.getRightChildIndex(index)

      if (
        leftIndex < this.heap.length &&
        this.compare(
          this.heap[leftIndex],
          this.heap[smallestIndex]
        ) < 0
      ) {
        smallestIndex = leftIndex
      }

      if (
        rightIndex < this.heap.length &&
        this.compare(
          this.heap[rightIndex],
          this.heap[smallestIndex]
        ) < 0
      ) {
        smallestIndex = rightIndex
      }

      if (smallestIndex === index) {
        break
      }

      ;[this.heap[index], this.heap[smallestIndex]] = [
        this.heap[smallestIndex],
        this.heap[index],
      ]

      index = smallestIndex
    }
  }

  peek() {
    return this.heap.length > 0 ? this.heap[0] : null
  }

  isEmpty() {
    return this.heap.length === 0
  }

  size() {
    return this.heap.length
  }
}

/*
 * Insert all pending applications into the Min-Heap,
 * then extract them in priority order.
 */
export function orderPendingApplications(applications) {
  const priorityQueue = new MinHeap()

  applications.forEach((application) => {
    priorityQueue.insert(application)
  })

  const orderedApplications = []

  while (!priorityQueue.isEmpty()) {
    orderedApplications.push(priorityQueue.extractMin())
  }

  return orderedApplications
}
