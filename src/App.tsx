import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Toaster } from '@/components/ui/sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { Upload, Camera, Sparkles, AlertCircle, Eye, Key, Plus, X, Clock, Image as ImageIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { GoogleGenAI } from "@google/genai"

interface AgeTransformation {
  id: string
  age: number
  result: string
  generatedImage?: string
  timestamp: Date
  loading: boolean
  error?: string
}

function App() {
  const [apiKey, setApiKey] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [ages, setAges] = useState<string>('')
  const [transformations, setTransformations] = useState<AgeTransformation[]>([])
  const [globalLoading, setGlobalLoading] = useState(false)
  const [error, setError] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [selectedTransformations, setSelectedTransformations] = useState<Set<string>>(new Set())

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

  const analyzeAgeTransformation = async (targetAge: number): Promise<{ description: string; imageData?: string }> => {
    const ai = new GoogleGenAI({ apiKey })
    
    const base64Image = await convertToBase64(image!)
    
    // Create a detailed prompt for age transformation
    const prompt = `Create a realistic photograph showing how the person in this uploaded image would look at age ${targetAge}. 
    
    Analyze the current person's facial features, bone structure, hair, and overall appearance, then generate a new image that accurately depicts them at age ${targetAge}. Consider natural aging processes like:
    - Facial changes appropriate for the target age
    - Hair color and texture changes
    - Skin changes and wrinkles appropriate for the age
    - Overall appearance evolution
    - Fashion and style appropriate for someone that age in the current era
    
    Make the transformation realistic and natural-looking while maintaining the person's core facial characteristics and identity. The generated image should be a clear, well-lit portrait photo.`

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image-preview",
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: image!.type,
                  data: base64Image
                }
              }
            ]
          }
        ]
      })

      let description = ''
      let imageData: string | undefined

      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          description = part.text
        } else if (part.inlineData) {
          imageData = part.inlineData.data
        }
      }

      return { description, imageData }
    } catch (error: any) {
      if (error.message?.includes('API key')) {
        throw new Error('Invalid API key. Please check your Gemini API key and try again.')
      } else if (error.message?.includes('rate limit') || error.message?.includes('429')) {
        throw new Error('API rate limit exceeded. Please wait a moment and try again.')
      } else if (error.message?.includes('quota')) {
        throw new Error('API quota exceeded. Please check your Gemini account usage.')
      } else {
        throw new Error(`Image generation failed: ${error.message || 'Unknown error'}`)
      }
    }
  }

  const parseAges = (agesInput: string): number[] => {
    return agesInput
      .split(',')
      .map(age => age.trim())
      .filter(age => age !== '')
      .map(age => parseInt(age))
      .filter(age => !isNaN(age) && age >= 0 && age <= 120)
  }

  const analyzeMultipleAges = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your Gemini API key first.')
      return
    }

    if (!image) {
      setError('Please upload an image first.')
      return
    }

    const ageList = parseAges(ages)
    if (ageList.length === 0) {
      setError('Please enter valid ages between 0 and 120, separated by commas.')
      return
    }

    if (ageList.length > 6) {
      setError('Please limit to 6 ages maximum for optimal performance.')
      return
    }

    setGlobalLoading(true)
    setError('')

    // Create initial transformation objects
    const newTransformations: AgeTransformation[] = ageList.map(age => ({
      id: `${age}-${Date.now()}`,
      age,
      result: '',
      timestamp: new Date(),
      loading: true
    }))

    setTransformations(newTransformations)

    // Process each age transformation
    const results = await Promise.allSettled(
      newTransformations.map(async (transformation) => {
        try {
          const { description, imageData } = await analyzeAgeTransformation(transformation.age)
          return { 
            ...transformation, 
            result: description || `Generated image for age ${transformation.age}`,
            generatedImage: imageData ? `data:image/png;base64,${imageData}` : undefined,
            loading: false 
          }
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : 'Image generation failed'
          return { ...transformation, error: errorMessage, loading: false }
        }
      })
    )

    // Update transformations with results
    const completedTransformations = results.map((result, index) => 
      result.status === 'fulfilled' ? result.value : newTransformations[index]
    )

    setTransformations(completedTransformations)
    setGlobalLoading(false)

    const successCount = completedTransformations.filter(t => (t.result || t.generatedImage) && !t.error).length
    const errorCount = completedTransformations.filter(t => t.error).length

    if (successCount > 0) {
      toast.success(`${successCount} age transformation${successCount > 1 ? 's' : ''} completed!`)
    }
    if (errorCount > 0) {
      toast.error(`${errorCount} transformation${errorCount > 1 ? 's' : ''} failed`)
    }
  }

  const removeTransformation = (id: string) => {
    setTransformations(prev => prev.filter(t => t.id !== id))
    setSelectedTransformations(prev => {
      const newSet = new Set(prev)
      newSet.delete(id)
      return newSet
    })
  }

  const toggleTransformationSelection = (id: string) => {
    setSelectedTransformations(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const clearSelectedTransformations = () => {
    setTransformations(prev => prev.filter(t => !selectedTransformations.has(t.id)))
    setSelectedTransformations(new Set())
  }

  const clearAllTransformations = () => {
    setTransformations([])
    setSelectedTransformations(new Set())
    setAges('')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-card to-background p-4">
      <Toaster />
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4 py-8">
          <div className="flex items-center justify-center gap-3">
            <Sparkles className="w-8 h-8 text-accent" weight="fill" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Age Vision
            </h1>
          </div>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Upload your photo and see how you'd look at different ages with AI-generated images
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

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Upload Section */}
          <Card className="lg:col-span-2 p-6">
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
                <Label htmlFor="ages-input">Target Ages</Label>
                <Input
                  id="ages-input"
                  type="text"
                  placeholder="Enter ages separated by commas (e.g., 5, 25, 45, 65)"
                  value={ages}
                  onChange={(e) => setAges(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Enter up to 6 ages (0-120) separated by commas for AI image generation
                </p>
              </div>

              <Button
                onClick={analyzeMultipleAges}
                disabled={globalLoading || !apiKey || !image || !ages.trim()}
                className="w-full"
                size="lg"
              >
                {globalLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                    Generating Images...
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4 mr-2" />
                    Generate Age Images
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Results Section */}
          <Card className="lg:col-span-3 p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-accent" />
                  <Label className="text-base font-semibold">Generated Age Images</Label>
                </div>
                {transformations.length > 0 && (
                  <div className="flex gap-2">
                    {selectedTransformations.size > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearSelectedTransformations}
                        className="text-xs"
                      >
                        <X className="w-3 h-3 mr-1" />
                        Remove Selected
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearAllTransformations}
                      className="text-xs"
                    >
                      Clear All
                    </Button>
                  </div>
                )}
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {transformations.length === 0 && !globalLoading && !error && (
                <div className="text-center py-12 text-muted-foreground">
                  <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Upload a photo and enter ages to generate age transformations</p>
                </div>
              )}

              {transformations.length > 0 && (
                <div className="grid gap-4">
                  {transformations.map((transformation) => (
                    <Card key={transformation.id} className="p-4 relative hover:shadow-sm transition-shadow">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={selectedTransformations.has(transformation.id)}
                              onCheckedChange={() => toggleTransformationSelection(transformation.id)}
                              className="data-[state=checked]:bg-accent data-[state=checked]:border-accent"
                            />
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-muted-foreground" />
                              <span className="font-semibold text-lg">Age {transformation.age}</span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeTransformation(transformation.id)}
                            className="hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>

                        {transformation.loading && (
                          <div className="space-y-2">
                            <div className="h-3 bg-muted rounded shimmer"></div>
                            <div className="h-3 bg-muted rounded shimmer"></div>
                            <div className="h-3 bg-muted rounded shimmer w-2/3"></div>
                          </div>
                        )}

                        {transformation.error && (
                          <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="text-sm">
                              {transformation.error}
                            </AlertDescription>
                          </Alert>
                        )}

                        {transformation.result && !transformation.loading && !transformation.error && (
                          <div className="space-y-3">
                            {transformation.generatedImage && (
                              <div className="relative">
                                <img 
                                  src={transformation.generatedImage}
                                  alt={`Generated appearance at age ${transformation.age}`}
                                  className="w-full max-w-sm mx-auto rounded-lg border shadow-sm"
                                />
                                <Badge 
                                  variant="secondary" 
                                  className="absolute top-2 left-2 bg-background/90 backdrop-blur-sm"
                                >
                                  Age {transformation.age}
                                </Badge>
                              </div>
                            )}
                            {transformation.result && (
                              <div className="bg-gradient-to-r from-accent/10 to-primary/10 p-3 rounded-lg border">
                                <p className="text-sm leading-relaxed">{transformation.result}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Comparison View */}
        {transformations.filter(t => (t.result || t.generatedImage) && !t.error).length > 1 && (
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-5 h-5 text-primary" />
                <Label className="text-base font-semibold">Side-by-Side Comparison</Label>
              </div>
              
              <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {transformations
                  .filter(t => (t.result || t.generatedImage) && !t.error)
                  .sort((a, b) => a.age - b.age)
                  .map((transformation) => (
                    <Card key={`compare-${transformation.id}`} className="p-4 bg-gradient-to-br from-card to-muted/20 hover:shadow-md transition-shadow">
                      <div className="space-y-3">
                        <div className="text-center">
                          <Badge variant="secondary" className="text-sm font-semibold">
                            Age {transformation.age}
                          </Badge>
                        </div>
                        {transformation.generatedImage && (
                          <div className="relative">
                            <img 
                              src={transformation.generatedImage}
                              alt={`Comparison at age ${transformation.age}`}
                              className="w-full aspect-square object-cover rounded-lg border"
                            />
                          </div>
                        )}
                        {transformation.result && (
                          <div className="bg-background/50 p-3 rounded-lg border">
                            <p className="text-xs leading-relaxed text-center">
                              {transformation.result}
                            </p>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
              </div>
            </div>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground py-4">
          Powered by Google Gemini AI Image Generation • No data is stored or transmitted beyond your session
        </div>
      </div>
    </div>
  )
}

export default App