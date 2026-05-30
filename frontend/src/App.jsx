import { useState } from 'react'
import ChatInterface from './components/ChatInterface'
import DocumentUpload from './components/DocumentUpload'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <section id="center">
        <div><ChatInterface/></div>
        </section>
      <section id="center">
        <div><DocumentUpload/></div>
        </section>
          </>
  )
}

export default App
