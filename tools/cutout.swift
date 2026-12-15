// usage: swift tools/cutout.swift in.jpg out.png [instance|person] [exposureEV] [shadows]
import Foundation
import Vision
import CoreImage
import CoreImage.CIFilterBuiltins
import ImageIO
import UniformTypeIdentifiers

let a = CommandLine.arguments
let input = URL(fileURLWithPath: a[1]), output = URL(fileURLWithPath: a[2])
let mode = a.count > 3 ? a[3] : "instance"
let ev = a.count > 4 ? Float(a[4])! : 0
let shadows = a.count > 5 ? Float(a[5])! : 0

let src = CIImage(contentsOf: input, options: [.applyOrientationProperty: true])!
let handler = VNImageRequestHandler(ciImage: src)
var mask: CIImage
if mode == "person" {
  let r = VNGeneratePersonSegmentationRequest()
  r.qualityLevel = .accurate
  r.outputPixelFormat = kCVPixelFormatType_OneComponent8
  try handler.perform([r])
  mask = CIImage(cvPixelBuffer: r.results!.first!.pixelBuffer)
  mask = mask.transformed(by: CGAffineTransform(scaleX: src.extent.width / mask.extent.width, y: src.extent.height / mask.extent.height))
} else {
  let r = VNGenerateForegroundInstanceMaskRequest()
  try handler.perform([r])
  let obs = r.results!.first!
  let buf = try obs.generateScaledMaskForImage(forInstances: obs.allInstances, from: handler)
  mask = CIImage(cvPixelBuffer: buf)
}

var img = src
if ev != 0 { let f = CIFilter.exposureAdjust(); f.inputImage = img; f.ev = ev; img = f.outputImage! }
if shadows != 0 { let f = CIFilter.highlightShadowAdjust(); f.inputImage = img; f.shadowAmount = shadows; f.highlightAmount = 1; img = f.outputImage! }

let blend = CIFilter.blendWithMask()
blend.inputImage = img
blend.backgroundImage = CIImage(color: .clear).cropped(to: src.extent)
blend.maskImage = mask
let out = blend.outputImage!.cropped(to: src.extent)
let ctx = CIContext()
try ctx.writePNGRepresentation(of: out, to: output, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok", src.extent.width, src.extent.height)
