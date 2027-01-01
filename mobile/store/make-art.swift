import AppKit
import CoreText
import UniformTypeIdentifiers

let palette = try String(contentsOfFile: "public/palette.css", encoding: .utf8)

func hex(_ name: String) throws -> String {
    guard let marker = palette.range(of: "--\(name):#"),
          let value = palette[marker.upperBound...].split(separator: ";", maxSplits: 1).first,
          value.count == 6, UInt32(value, radix: 16) != nil else {
        throw CocoaError(.fileReadCorruptFile)
    }
    return "#" + value
}

func color(_ hex: String) -> CGColor {
    let rgb = UInt32(hex.dropFirst(), radix: 16)!
    return CGColor(srgbRed: CGFloat((rgb >> 16) & 255) / 255,
                   green: CGFloat((rgb >> 8) & 255) / 255,
                   blue: CGFloat(rgb & 255) / 255, alpha: 1)
}

let brand = try hex("brand")
let ink = try hex("ink")
let accent = try hex("accent")
let amber = try hex("hero-highlight")
let ivory = "#fffaf1"
let mint = "#a3e4d3"
let laneWidth: CGFloat = 6
let marker = CGRect(x: 23.25, y: 44.75, width: 6.5, height: 6.5)

func point(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }

let route = CGMutablePath()
route.move(to: point(17, 48))
route.addLine(to: point(17, 23))
route.addQuadCurve(to: point(24, 16), control: point(17, 16))
route.addLine(to: point(33, 16))
route.addCurve(to: point(33, 32), control1: point(44, 16), control2: point(44, 32))
route.addLine(to: point(27, 32))
route.move(to: point(33, 32))
route.addLine(to: point(38, 32))
route.addCurve(to: point(38, 48), control1: point(50, 32), control2: point(50, 48))
route.addLine(to: point(35, 48))

func number(_ value: CGFloat) -> String {
    let rounded = (value * 100).rounded() / 100
    return rounded == rounded.rounded() ? String(Int(rounded)) : String(Double(rounded))
}

func pathData(_ path: CGPath) -> String {
    var commands: [String] = []
    path.applyWithBlock { element in
        let entry = element.pointee
        func coordinate(_ i: Int) -> String {
            "\(number(entry.points[i].x)) \(number(entry.points[i].y))"
        }
        switch entry.type {
        case .moveToPoint: commands.append("M" + coordinate(0))
        case .addLineToPoint: commands.append("L" + coordinate(0))
        case .addQuadCurveToPoint: commands.append("Q" + coordinate(0) + " " + coordinate(1))
        case .addCurveToPoint: commands.append("C" + coordinate(0) + " " + coordinate(1) + " " + coordinate(2))
        case .closeSubpath: commands.append("Z")
        @unknown default: preconditionFailure("Unsupported path element")
        }
    }
    return commands.joined(separator: " ")
}

func write(_ path: String, _ contents: String) throws {
    try Data((contents + "\n").utf8).write(to: URL(fileURLWithPath: path), options: .atomic)
}

let tile = """
<rect width="64" height="64" rx="15" fill="\(brand)"/>
<path d="\(pathData(route))" fill="none" stroke="\(ivory)" stroke-width="\(number(laneWidth))" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="\(number(marker.midX))" cy="\(number(marker.midY))" r="\(number(marker.width / 2))" fill="\(amber)"/>
"""
try write("public/logo.svg", """
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
\(tile)
</svg>
""")

// Outline the lettering so the artwork has the same proportions on every device.
let lettering = NSMutableAttributedString(string: "")
for (text, name) in [("Bilkjøps", "AvenirNext-Bold"), ("guiden", "AvenirNext-DemiBold")] {
    guard let font = NSFont(name: name, size: 36) else { throw CocoaError(.fileReadUnknown) }
    lettering.append(NSAttributedString(string: text, attributes: [.font: font, .kern: -0.85]))
}
let line = CTLineCreateWithAttributedString(lettering)
let words = (CTLineGetGlyphRuns(line) as! [CTRun]).map { run -> CGPath in
    let outline = CGMutablePath()
    let attributes = CTRunGetAttributes(run) as NSDictionary
    let font = attributes[kCTFontAttributeName] as! CTFont
    for index in 0..<CTRunGetGlyphCount(run) {
        var glyph: CGGlyph = 0
        var position = CGPoint.zero
        CTRunGetGlyphs(run, CFRangeMake(index, 1), &glyph)
        CTRunGetPositions(run, CFRangeMake(index, 1), &position)
        if let glyphOutline = CTFontCreatePathForGlyph(font, glyph, nil) {
            let transform = CGAffineTransform(translationX: 79 + position.x, y: 41).scaledBy(x: 1, y: -1)
            outline.addPath(glyphOutline, transform: transform)
        }
    }
    return outline
}
let lockupWidth = Int(ceil(words.map { $0.boundingBoxOfPath.maxX }.max()!)) + 2
try write("public/brand.svg", """
<svg xmlns="http://www.w3.org/2000/svg" width="\(lockupWidth)" height="64" viewBox="0 0 \(lockupWidth) 64">
<title>Bilkjøpsguiden</title>
<style>
  @media (prefers-color-scheme: dark) {
    .name { fill: \(ivory); }
    .guide { fill: \(mint); }
  }
</style>
\(tile)
<path class="name" fill="\(ink)" d="\(pathData(words[0]))"/>
<path class="guide" fill="\(accent)" d="\(pathData(words[1]))"/>
</svg>
""")

let markerPath = pathData(CGPath(ellipseIn: marker, transform: nil))
func androidMark(lane: String, waypoint: String) -> String {
    """
    <vector xmlns:android="http://schemas.android.com/apk/res/android"
        android:width="108dp" android:height="108dp" android:viewportWidth="84" android:viewportHeight="84">
        <group android:translateX="10" android:translateY="10">
            <path android:strokeColor="\(lane)" android:strokeWidth="\(number(laneWidth))"
                android:strokeLineCap="round" android:strokeLineJoin="round" android:pathData="\(pathData(route))" />
            <path android:fillColor="\(waypoint)" android:pathData="\(markerPath)" />
        </group>
    </vector>
    """
}
let drawables = "mobile/android/app/src/main/res/drawable"
try write(drawables + "/guide_mark.xml", androidMark(lane: "#FFFFFF", waypoint: "#FFFFFF"))
try write(drawables + "/guide_launcher_mark.xml", androidMark(lane: ivory, waypoint: amber))

func graphic(width: Int, height: Int, type: UTType = .png, opaque: Bool = true,
             draw: (CGContext) -> Void) throws -> Data {
    let alpha: CGImageAlphaInfo = opaque ? .noneSkipLast : .premultipliedLast
    let context = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: alpha.rawValue)!
    context.interpolationQuality = .high
    draw(context)
    let bytes = NSMutableData()
    let output = CGImageDestinationCreateWithData(bytes, type.identifier as CFString, 1, nil)!
    let options = type == .jpeg ? [kCGImageDestinationLossyCompressionQuality: 0.88] as CFDictionary : nil
    CGImageDestinationAddImage(output, context.makeImage()!, options)
    guard CGImageDestinationFinalize(output) else { throw CocoaError(.fileWriteUnknown) }
    return bytes as Data
}

func drawTile(_ ctx: CGContext, x: CGFloat, y: CGFloat, size: CGFloat,
              rounded: Bool, markScale: CGFloat) {
    ctx.saveGState()
    ctx.translateBy(x: x, y: y + size)
    ctx.scaleBy(x: size / 64, y: -size / 64)
    let bounds = CGRect(x: 0, y: 0, width: 64, height: 64)
    ctx.setFillColor(color(brand))
    ctx.addPath(rounded ? CGPath(roundedRect: bounds, cornerWidth: 15, cornerHeight: 15, transform: nil)
                        : CGPath(rect: bounds, transform: nil))
    ctx.fillPath()
    ctx.translateBy(x: 32 * (1 - markScale), y: 32 * (1 - markScale))
    ctx.scaleBy(x: markScale, y: markScale)
    ctx.setStrokeColor(color(ivory))
    ctx.setLineWidth(laneWidth)
    ctx.setLineCap(.round)
    ctx.setLineJoin(.round)
    ctx.addPath(route)
    ctx.strokePath()
    ctx.setFillColor(color(amber))
    ctx.fillEllipse(in: marker)
    ctx.restoreGState()
}

func icon(_ side: Int, rounded: Bool, markScale: CGFloat) throws -> Data {
    try graphic(width: side, height: side, opaque: !rounded) {
        drawTile($0, x: 0, y: 0, size: CGFloat(side), rounded: rounded, markScale: markScale)
    }
}

let icons: [(path: String, side: Int, rounded: Bool, scale: CGFloat)] = [
    ("public/publisher-logo.png", 192, true, 1.08),
    ("mobile/ios/App/Assets.xcassets/AppIcon.appiconset/AppIcon.png", 1024, false, 1.14),
    ("mobile/store/play-icon.png", 512, false, 1.14)
]
for entry in icons {
    try icon(entry.side, rounded: entry.rounded, markScale: entry.scale)
        .write(to: URL(fileURLWithPath: entry.path), options: .atomic)
}

func littleEndian<T: FixedWidthInteger>(_ value: T) -> Data {
    withUnsafeBytes(of: value.littleEndian) { Data($0) }
}
let sizes = [16, 32, 48]
var directory = Data([0, 0, 1, 0, UInt8(sizes.count), 0])
var images = Data()
for side in sizes {
    let png = try icon(side, rounded: true, markScale: 1.14)
    directory.append(contentsOf: [UInt8(side), UInt8(side), 0, 0, 1, 0, 32, 0])
    directory.append(littleEndian(UInt32(png.count)))
    directory.append(littleEndian(UInt32(6 + sizes.count * 16 + images.count)))
    images.append(png)
}
try (directory + images).write(to: URL(fileURLWithPath: "public/favicon.ico"), options: .atomic)

guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: "public/media/fjord.webp") as CFURL, nil),
      let photo = CGImageSourceCreateImageAtIndex(source, 0, nil) else { throw CocoaError(.fileReadCorruptFile) }

func shareArtwork(width: Int, height: Int, type: UTType) throws -> Data {
    try graphic(width: width, height: height, type: type) { ctx in
        let w = CGFloat(width)
        let h = CGFloat(height)
        let photoScale = max(w / CGFloat(photo.width), h / CGFloat(photo.height))
        let photoWidth = CGFloat(photo.width) * photoScale
        let photoHeight = CGFloat(photo.height) * photoScale
        ctx.draw(photo, in: CGRect(x: w - photoWidth, y: (h - photoHeight) / 2, width: photoWidth, height: photoHeight))

        let dark = color(brand)
        let gradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
            colors: [dark, dark.copy(alpha: 0.85)!, dark.copy(alpha: 0.22)!, dark.copy(alpha: 0)!] as CFArray,
            locations: [0, 0.31, 0.63, 1])!
        ctx.drawLinearGradient(gradient, start: .zero, end: point(w, 0), options: [])

        let left = (w * 0.065).rounded()
        let size = (w * 0.082).rounded()

        // The keyline keeps the tile visible against the dark side of the image.
        let keyline = CGRect(x: left - 2, y: h * 0.56 - 2, width: size + 4, height: size + 4)
        ctx.setFillColor(color(mint).copy(alpha: 0.52)!)
        ctx.addPath(CGPath(roundedRect: keyline, cornerWidth: size / 4, cornerHeight: size / 4, transform: nil))
        ctx.fillPath()
        drawTile(ctx, x: left, y: h * 0.56, size: size, rounded: true, markScale: 1)

        let textScale = w * 0.0017
        ctx.saveGState()
        ctx.translateBy(x: left - 79 * textScale, y: h * 0.52)
        ctx.scaleBy(x: textScale, y: -textScale)
        for (word, fill) in zip(words, [ivory, mint]) {
            ctx.setFillColor(color(fill))
            ctx.addPath(word)
            ctx.fillPath()
        }
        ctx.restoreGState()

        let subtitle = NSAttributedString(string: "Finn bilen som passer deg", attributes: [
            .font: NSFont(name: "AvenirNext-Medium", size: w * 0.026)!,
            .foregroundColor: NSColor(cgColor: color(ivory))!
        ])
        ctx.textMatrix = .identity
        ctx.textPosition = point(left + 1, h * 0.52 - 41 * textScale - w * 0.041)
        CTLineDraw(CTLineCreateWithAttributedString(subtitle), ctx)
    }
}

try shareArtwork(width: 1200, height: 630, type: .jpeg)
    .write(to: URL(fileURLWithPath: "public/social-card.jpg"), options: .atomic)
try shareArtwork(width: 1024, height: 500, type: .png)
    .write(to: URL(fileURLWithPath: "mobile/store/play-feature.png"), options: .atomic)
