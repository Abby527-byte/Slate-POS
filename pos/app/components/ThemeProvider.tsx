"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"

type Theme = "dark" | "light"

type ThemeContextType = {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

// Key tema dibuat per akun, misalnya "theme_12". Tamu pakai "theme_guest".
function getThemeKey() {
  try {
    const userString = localStorage.getItem("user")
    const id = userString ? JSON.parse(userString).id : "guest"
    return `theme_${id}`
  } catch {
    return "theme_guest"
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark")

  // Baca tema milik akun yang sedang login
  const loadTheme = useCallback(() => {
    const saved = localStorage.getItem(getThemeKey()) as Theme | null
    const next: Theme = saved === "light" || saved === "dark" ? saved : "dark"
    setThemeState(next)
    document.documentElement.setAttribute("data-theme", next)
  }, [])

  useEffect(() => {
    loadTheme()

    // Dengarkan perubahan login/logout di tab ini (lihat catatan di bawah)
    window.addEventListener("auth-change", loadTheme)
    window.addEventListener("storage", loadTheme)
    return () => {
      window.removeEventListener("auth-change", loadTheme)
      window.removeEventListener("storage", loadTheme)
    }
  }, [loadTheme])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    localStorage.setItem(getThemeKey(), newTheme)
    document.documentElement.setAttribute("data-theme", newTheme)
  }

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark")
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}