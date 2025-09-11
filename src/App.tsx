import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Toaster } from '@/components/ui/sonner'
import { Upload, Camera, Sparkles, AlertCircle, Eye, Key } from '@phosphor-icons/react'
import { toast } from 'sonner'

function App() {
  const [apiKey, setApiKey] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [age, setAge] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB. Please compress your image and try again.')
      return
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, GIF, WebP).')
      return
    }

    setImage(file)
    setError('')
    
    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      const fakeEvent = {
        target: { files: [file] }
      } as React.ChangeEvent<HTMLInputElement>
      handleImageUpload(fakeEvent)
    }
  }

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const base64 = reader.result as string
        // Remove data:image/jpeg;base64, prefix
        const base64Data = base64.split(',')[1]
        resolve(base64Data)
      }
      reader.onerror = reject
    })
  }

  const analyzeImage = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your Gemini API key first.')
      return
    }

    if (!image) {
      setError('Please upload an image first.')
      return
    }

    if (!age.trim() || isNaN(Number(age)) || Number(age) < 0 || Number(age) > 120) {
      setError('Please enter a valid age between 0 and 120.')
      return
    }

    setLoading(true)
    setError('')
    setResult('')

    try {
      const base64Image = await convertToBase64(image)
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: `Analyze this photo and imagine how this person might have looked or will look at age ${age}. Be creative and thoughtful in your description, considering natural aging processes, fashion trends of different eras, and life experiences that might show on their face. Keep the description positive and engaging, around 100-150 words. Focus on physical characteristics like facial features, hair, skin, and overall appearance changes that would be age-appropriate.`
              },
              {
                inlineData: {
                  mimeType: image.type,
                  data: base64Image
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 200,
          }
        })
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid API key. Please check your Gemini API key and try again.')
        } else if (response.status === 429) {
          throw new Error('API rate limit exceeded. Please wait a moment and try again.')
        } else {
          throw new Error(`API request failed: ${response.status}`)
        }
      }

      const data = await response.json()
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        const generatedText = data.candidates[0].content.parts[0].text
        setResult(generatedText)
        toast.success('Age transformation complete!')
      } else {
        throw new Error('No response generated. Please try again with a different image or age.')
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.'
      setError(errorMessage)
      toast.error('Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background p-4">
      <Toaster />
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4 py-8">
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="w-8 h-8 text-accent" weight="fill" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Age Vision
            </h1>
          </div>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Discover how you might have looked at different ages with AI-powered photo analysis
          </p>
        </div>

        {/* API Key Section */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-primary" />
              <Label className="text-base font-semibold">Gemini API Key</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowApiKey(!showApiKey)}
                className="text-xs"
              >
                {showApiKey ? 'Hide' : 'Show'}
              </Button>
            </div>
            <Input
              type={showApiKey ? 'text' : 'password'}
              placeholder="Enter your Gemini API key..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Your API key is stored only in memory and never saved. 
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline ml-1">
                Get your free API key here
              </a>
            </p>
          </div>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Upload Section */}
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Camera className="w-5 h-5 text-primary" />
                <Label className="text-base font-semibold">Upload Photo</Label>
              </div>
              
              <div
                className="border-2 border-dashed border-border hover:border-primary transition-colors rounded-lg p-8 text-center cursor-pointer group"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('image-upload')?.click()}
              >
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                
                {imagePreview ? (
                  <div className="space-y-4">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-32 h-32 object-cover rounded-lg mx-auto"
                    />
                    <div className="flex items-center justify-center gap-2">
                      <Badge variant="secondary">{image?.name}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Click to change image</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="w-12 h-12 text-muted-foreground group-hover:text-primary transition-colors mx-auto" />
                    <div>
                      <p className="text-base font-medium">Drop your photo here</p>
                      <p className="text-sm text-muted-foreground">or click to browse</p>
                    </div>
                    <div className="flex justify-center gap-2 flex-wrap">
                      <Badge variant="outline">JPG</Badge>
                      <Badge variant="outline">PNG</Badge>
                      <Badge variant="outline">GIF</Badge>
                      <Badge variant="outline">WebP</Badge>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="age-input">Target Age</Label>
                <Input
                  id="age-input"
                  type="number"
                  placeholder="Enter age (0-120)"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  min="0"
                  max="120"
                />
              </div>

              <Button
                onClick={analyzeImage}
                disabled={loading || !apiKey || !image || !age}
                className="w-full"
                size="lg"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 mr-2" />
                    Transform Image
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Results Section */}
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-accent" />
                <Label className="text-base font-semibold">Age Transformation</Label>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {loading && (
                <div className="space-y-3">
                  <div className="h-4 bg-muted rounded shimmer"></div>
                  <div className="h-4 bg-muted rounded shimmer"></div>
                  <div className="h-4 bg-muted rounded shimmer w-3/4"></div>
                </div>
              )}

              {result && !loading && (
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-accent/10 to-primary/10 p-4 rounded-lg border">
                    <p className="text-sm leading-relaxed">{result}</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setResult('')
                      setAge('')
                    }}
                    className="w-full"
                  >
                    Try Another Age
                  </Button>
                </div>
              )}

              {!result && !loading && !error && (
                <div className="text-center py-12 text-muted-foreground">
                  <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Upload a photo and enter an age to see the transformation</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground py-4">
          Powered by Google Gemini AI • No data is stored or transmitted beyond your session
        </div>
      </div>
    </div>
  )
}

export default App