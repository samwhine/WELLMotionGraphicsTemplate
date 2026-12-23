'use client'

import { useState, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from './ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Slider } from './ui/slider'
import { Label } from './ui/label'
import { Switch } from './ui/switch'
import { cn } from '@/lib/utils'
import { Download, X, Loader2, CheckCircle, AlertCircle } from 'lucide-react'

interface ExportOptions {
  format: 'mp4' | 'webm' | 'png-sequence' | 'png' | 'jpg'
  codec: 'h264' | 'vp9' | 'vp8'
  quality: number
  bitrate: number
  transparent: boolean
  includeAudio: boolean
}

const DEFAULT_OPTIONS: ExportOptions = {
  format: 'mp4',
  codec: 'h264',
  quality: 0.9,
  bitrate: 8000000,
  transparent: false,
  includeAudio: false,
}

function getResolutionSize(ratio: string, resolution: string): { width: number; height: number } {
  const baseWidth = 1920
  const baseHeight = 1080
  
  switch (ratio) {
    case '16:9': return { width: baseWidth, height: baseHeight }
    case '9:16': return { width: baseHeight, height: baseWidth }
    case '1:1': return { width: 1080, height: 1080 }
    case '4:5': return { width: 864, height: 1080 }
    default: return { width: baseWidth, height: baseHeight }
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to create blob'))
    }, type)
  })
}

export function ExportPanel() {
  const { currentTemplate, params, assets, duration, fps, ratio, resolution, background, seed } = useAppStore()
  const [options, setOptions] = useState<ExportOptions>(DEFAULT_OPTIONS)
  const [isExporting, setIsExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState<'preparing' | 'encoding' | 'finalizing' | 'complete' | 'error'>('preparing')
  const [error, setError] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultFilename, setResultFilename] = useState('')
  
  const canExport = !!currentTemplate
  
  const updateOption = useCallback(<K extends keyof ExportOptions>(key: K, value: ExportOptions[K]) => {
    setOptions(prev => ({ ...prev, [key]: value }))
  }, [])
  
  const handleExport = async () => {
    if (!currentTemplate) return
    
    setIsExporting(true)
    setProgress(0)
    setStage('preparing')
    setError(null)
    setResultBlob(null)
    
    try {
      const { width, height } = getResolutionSize(ratio, resolution)
      const totalFrames = Math.ceil(duration * fps)
      
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { alpha: options.transparent })!
      
      setStage('encoding')
      
      let chunks: BlobPart[] = []
      let recorder: MediaRecorder | null = null
      let zipChunks: Uint8Array[] = []
      let zipDone = false
      
      if (options.format !== 'png-sequence' && options.format !== 'png' && options.format !== 'jpg') {
        const mimeType = options.format === 'mp4' 
          ? `video/mp4;codecs=${options.codec}`
          : `video/${options.format};codecs=${options.codec}`
        
        const stream = canvas.captureStream(fps)
        recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: options.bitrate })
        
        recorder.ondataavailable = (e: BlobEvent) => {
          if (e.data.size > 0) chunks.push(e.data)
        }
        
        recorder.start(100)
      }
      
      let zip: { add: (file: { filename: string; data: Uint8Array }) => void; end: () => void } | null = null
      let fflateModule: { Zip: new (cb: (err: Error | null, chunk: Uint8Array | null, final: boolean) => void) => { add: (file: any) => void; end: () => void }; ZipPassThrough: new (filename: string) => any } | null = null
      
      if (options.format === 'png-sequence') {
        fflateModule = await import('fflate')
        zip = new fflateModule.Zip((err: Error | null, chunk: Uint8Array | null, final: boolean) => {
          if (err) {
            console.error('Zip error:', err)
            return
          }
          if (chunk) zipChunks.push(chunk)
          if (final) zipDone = true
        })
      }
      
      for (let frame = 0; frame < totalFrames; frame++) {
        const t = frame / fps
        const frameProgress = frame / totalFrames
        
        ctx.clearRect(0, 0, width, height)
        
        const renderCtx = {
          canvas,
          ctx,
          width,
          height,
          ratio,
          fps,
          duration,
          background: options.transparent ? { type: 'transparent' as const } : background,
          assets,
          time: t,
          progress: frameProgress,
          frame,
          totalFrames,
          isExport: true,
          seed,
        }
        
        currentTemplate.render(renderCtx, t, params, assets)
        
        if (options.format === 'png-sequence' && zip && fflateModule) {
          const blob = await canvasToBlob(canvas, 'image/png')
          const arrayBuffer = await blob.arrayBuffer()
          const uint8Array = new Uint8Array(arrayBuffer)
          const zipFile = new fflateModule.ZipPassThrough(`frame_${frame.toString().padStart(5, '0')}.png`)
          zipFile.push(uint8Array, true)
          zip.add(zipFile)
        } else if (frame === 0 && (options.format === 'png' || options.format === 'jpg')) {
          const blob = await canvasToBlob(canvas, `image/${options.format}`)
          setResultBlob(blob)
          setResultFilename(`${currentTemplate.id}_frame.${options.format}`)
          break
        }
        
        setProgress(((frame + 1) / totalFrames) * 100)
        
        if (frame % 5 === 0) {
          await new Promise(r => setTimeout(r, 0))
        }
      }
      
      setStage('finalizing')
      
      if (options.format === 'png-sequence' && zip) {
        zip.end()
        while (!zipDone) {
          await new Promise(r => setTimeout(r, 10))
        }
        const zipBlob = new Blob(zipChunks as BlobPart[], { type: 'application/zip' })
        setResultBlob(zipBlob)
        setResultFilename(`${currentTemplate.id}_${Date.now()}.zip`)
      } else if (recorder) {
        await new Promise<void>((resolve) => {
          if (!recorder) return resolve()
          recorder.onstop = () => resolve()
          recorder.stop()
        })
        
        const blob = new Blob(chunks, { type: recorder.mimeType })
        setResultBlob(blob)
        setResultFilename(`${currentTemplate.id}_${Date.now()}.${options.format}`)
      }
      
      setStage('complete')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
      setStage('error')
    } finally {
      setIsExporting(false)
    }
  }
  
  const downloadResult = () => {
    if (resultBlob && resultFilename) {
      const url = URL.createObjectURL(resultBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = resultFilename
      a.click()
      URL.revokeObjectURL(url)
    }
  }
  
  const resetExport = () => {
    setStage('preparing')
    setProgress(0)
    setError(null)
    setResultBlob(null)
    setResultFilename('')
  }
  
  const isVideoFormat = options.format === 'mp4' || options.format === 'webm'
  const isImageFormat = options.format === 'png' || options.format === 'jpg'
  const isZipFormat = options.format === 'png-sequence'
  
  return (
    <div className="space-y-4 p-4 bg-card border border-border rounded-xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Export</h2>
        {resultBlob && (
          <Button variant="ghost" size="sm" onClick={resetExport}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      
      {!canExport ? (
        <div className="text-center py-8 text-muted-foreground">
          <p>Pilih template terlebih dahulu</p>
        </div>
      ) : stage === 'complete' ? (
        <div className="text-center py-4">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
          <p className="font-medium">Export selesai!</p>
          <p className="text-sm text-muted-foreground">{resultFilename}</p>
          <Button className="mt-4 w-full h-12" onClick={downloadResult}>
            <Download className="h-4 w-4 mr-2" />
            Unduh {resultFilename}
          </Button>
        </div>
      ) : stage === 'error' ? (
        <div className="text-center py-4 text-destructive">
          <AlertCircle className="h-12 w-12 mx-auto mb-2" />
          <p className="font-medium">Export gagal</p>
          <p className="text-sm">{error}</p>
          <Button variant="outline" className="mt-4 w-full h-12" onClick={handleExport}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <div>
              <Label>Format</Label>
              <Select value={options.format} onValueChange={(v: string) => updateOption('format', v as ExportOptions['format'])} disabled={isExporting}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mp4">MP4 (H.264)</SelectItem>
                  <SelectItem value="webm">WebM (VP9)</SelectItem>
                  <SelectItem value="png-sequence">PNG Sequence (ZIP)</SelectItem>
                  <SelectItem value="png">PNG (Single Frame)</SelectItem>
                  <SelectItem value="jpg">JPG (Single Frame)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {isVideoFormat && (
              <div>
                <Label>Codec</Label>
                <Select value={options.codec} onValueChange={(v: string) => updateOption('codec', v as ExportOptions['codec'])} disabled={isExporting}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih codec" />
                  </SelectTrigger>
                  <SelectContent>
                    {options.format === 'mp4' && <SelectItem value="h264">H.264</SelectItem>}
                    {options.format === 'webm' && <SelectItem value="vp9">VP9</SelectItem>}
                    {options.format === 'webm' && <SelectItem value="vp8">VP8</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {isVideoFormat && (
              <div>
                <Label>Bitrate: {Math.round(options.bitrate / 1000000)} Mbps</Label>
                <Slider
                  value={[options.bitrate]}
                  onValueChange={([v]: number[]) => updateOption('bitrate', v)}
                  min={1000000}
                  max={50000000}
                  step={1000000}
                  disabled={isExporting}
                />
              </div>
            )}
            
            {(isZipFormat || isVideoFormat) && (
              <div className="flex items-center justify-between">
                <Label>Background Transparan</Label>
                <Switch
                  checked={options.transparent}
                  onCheckedChange={(v: boolean) => updateOption('transparent', v)}
                  disabled={isExporting || isImageFormat}
                />
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <Label>Include Audio</Label>
              <Switch
                checked={options.includeAudio}
                onCheckedChange={(v: boolean) => updateOption('includeAudio', v)}
                disabled={isExporting}
              />
            </div>
          </div>
          
          {isExporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{stage === 'preparing' && 'Menyiapkan...' || stage === 'encoding' && 'Mengkodekan...' || 'Menyelesaikan...'}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <Loader2 className="h-4 w-4 animate-spin text-primary mx-auto" />
            </div>
          )}
          
          {!isExporting && stage === 'preparing' && (
            <Button className="w-full h-12 text-lg" onClick={handleExport} disabled={!canExport}>
              <Download className="h-4 w-4 mr-2" />
              Export Video
            </Button>
          )}
        </>
      )}
    </div>
  )
}