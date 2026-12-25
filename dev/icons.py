import cairocffi as cairo, math
def icon(size, path):
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,size,size); c=cairo.Context(s); k=size/512
    c.set_source_rgb(0x0b/255,0x0d/255,0x10/255); c.rectangle(0,0,size,size); c.fill()
    # anneau de progression
    c.set_line_width(30*k); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgb(0.15,0.17,0.21); c.arc(256*k,256*k,190*k,0,2*math.pi); c.stroke()
    c.set_source_rgb(0xc8/255,0xf0/255,0x4a/255); c.arc(256*k,256*k,190*k,-math.pi/2,math.pi*1.15); c.stroke()
    c.select_font_face('DejaVu Sans',cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD); c.set_font_size(132*k)
    t='PAO'; xb,yb,w,h,_,_=c.text_extents(t); c.move_to(256*k-w/2-xb,256*k-h/2-yb); c.show_text(t)
    s.write_to_png(path)
for n in (180,192,512): icon(n,f'dist/icon-{n}.png')
print('icons ok')
