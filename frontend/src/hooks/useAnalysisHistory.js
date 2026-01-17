import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'wawa_analysis_history'
const MAX_HISTORY_ITEMS = 20

export function useAnalysisHistory() {
  const [history, setHistory] = useState([])

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setHistory(Array.isArray(parsed) ? parsed : [])
      }
    } catch (error) {
      console.error('Failed to load analysis history:', error)
      setHistory([])
    }
  }, [])

  // Save analysis to history
  const saveAnalysis = useCallback((data) => {
    const newEntry = {
      id: `analysis_${Date.now()}`,
      timestamp: new Date().toISOString(),
      projectName: data.projectName,
      location: data.location,
      buildingType: data.buildingType,
      geocode: data.geocode,
      weather: data.weather,
      analysis: data.analysis
    }

    setHistory(prev => {
      const updated = [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch (error) {
        console.error('Failed to save analysis history:', error)
      }
      return updated
    })

    return newEntry.id
  }, [])

  // Get a specific analysis by ID
  const getAnalysis = useCallback((id) => {
    return history.find(item => item.id === id)
  }, [history])

  // Delete an analysis
  const deleteAnalysis = useCallback((id) => {
    setHistory(prev => {
      const updated = prev.filter(item => item.id !== id)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch (error) {
        console.error('Failed to update analysis history:', error)
      }
      return updated
    })
  }, [])

  // Clear all history
  const clearHistory = useCallback(() => {
    setHistory([])
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (error) {
      console.error('Failed to clear analysis history:', error)
    }
  }, [])

  return {
    history,
    saveAnalysis,
    getAnalysis,
    deleteAnalysis,
    clearHistory
  }
}
