import AppKit
import UniformTypeIdentifiers

let palette = try String(contentsOfFile: "public/palette.css", encoding: .utf8)

func color(_ name: String) throws -> NSColor {
    guard let marker = palette.range(of: "--\(name):#"),
          let hex = palette[marker.upperBound...].split(separator: ";", maxSplits: 1).first else {
        throw CocoaError(.fileReadCorruptFile)
    }
    let expanded = hex.count == 3 ? hex.map { "\($0)\($0)" }.joined() : String(hex)
    guard expanded.count == 6, let rgb = UInt32(expanded, radix: 16) else {
        throw CocoaError(.fileReadCorruptFile)
    }
    return NSColor(srgbRed: CGFloat((rgb >> 16) & 255) / 255,
                   green: CGFloat((rgb >> 8) & 255) / 255,
                   blue: CGFloat(rgb & 255) / 255,
                   alpha: 1)
}

let brand = try color("brand")
let dark = try color("dark")
let paper = try color("paper")

func graphic(_ path: String, width: Int, height: Int, draw: (CGContext) -> Void) throws {
    let context = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    draw(context)
    let output = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(output, context.makeImage()!, nil)
    guard CGImageDestinationFinalize(output) else { throw CocoaError(.fileWriteUnknown) }
}

func road(_ ctx: CGContext, x: CGFloat, y: CGFloat, size: CGFloat) {
    ctx.saveGState()
    ctx.translateBy(x: x, y: y + size)
    ctx.scaleBy(x: size / 64, y: -size / 64)
    ctx.setFillColor(paper.cgColor)
    for points: [CGPoint] in [
        [CGPoint(x: 15, y: 47), CGPoint(x: 28, y: 17), CGPoint(x: 33, y: 17), CGPoint(x: 23.5, y: 47)],
        [CGPoint(x: 49, y: 47), CGPoint(x: 36, y: 17), CGPoint(x: 32, y: 17), CGPoint(x: 40.5, y: 47)]
    ] {
        ctx.addLines(between: points)
        ctx.closePath()
        ctx.fillPath()
    }
    ctx.setStrokeColor(paper.cgColor)
    ctx.setLineWidth(2.3)
    ctx.setLineCap(.round)
    ctx.strokeLineSegments(between: [CGPoint(x: 32, y: 25), CGPoint(x: 32, y: 31),
                                    CGPoint(x: 32, y: 36), CGPoint(x: 32, y: 43)])
    ctx.restoreGState()
}

let icons = [
    ("mobile/ios/App/Assets.xcassets/AppIcon.appiconset/AppIcon.png", 1024),
    ("mobile/store/play-icon.png", 512),
    ("public/icons/app-192.png", 192),
    ("public/icons/app-512.png", 512),
    ("public/icons/app-mask-512.png", 512)
]
for (path, side) in icons {
    try graphic(path, width: side, height: side) { ctx in
        let bounds = CGFloat(side)
        ctx.setFillColor(brand.cgColor)
        ctx.fill(CGRect(x: 0, y: 0, width: bounds, height: bounds))
        road(ctx, x: bounds * 0.07, y: bounds * 0.07, size: bounds * 0.86)
    }
}
let photo = CGImageSourceCreateWithURL(URL(fileURLWithPath: "public/media/fjord.webp") as CFURL, nil)
try graphic("mobile/store/play-feature.png", width: 1024, height: 500) { ctx in
    ctx.setFillColor(dark.cgColor)
    ctx.fill(CGRect(x: 0, y: 0, width: 1024, height: 500))
    if let photo, let image = CGImageSourceCreateImageAtIndex(photo, 0, nil) {
        let scale = max(1024 / CGFloat(image.width), 500 / CGFloat(image.height))
        let width = CGFloat(image.width) * scale
        let height = CGFloat(image.height) * scale
        ctx.draw(image, in: CGRect(x: (1024-width)/2, y: (500-height)/2, width: width, height: height))
    }
    let gradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
        colors: [dark.withAlphaComponent(0.98).cgColor, dark.withAlphaComponent(0.87).cgColor, dark.withAlphaComponent(0.05).cgColor] as CFArray,
        locations: [0, 0.53, 1])!
    ctx.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: 1024, y: 0), options: [])
    road(ctx, x: 56, y: 362, size: 91)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
    ("Bilkjøpsguide" as NSString).draw(at: CGPoint(x: 78, y: 241), withAttributes: [
        .font: NSFont.systemFont(ofSize: 76, weight: .heavy), .foregroundColor: paper, .kern: -4
    ])
    ("Finn bilen som passer deg." as NSString).draw(at: CGPoint(x: 82, y: 185), withAttributes: [
        .font: NSFont.systemFont(ofSize: 32, weight: .semibold), .foregroundColor: paper
    ])
    NSGraphicsContext.restoreGraphicsState()
}
