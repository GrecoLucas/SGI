import os
from PIL import Image, ImageDraw

def criar_crosshair_pixel_perfect():
    WIDTH = 1920
    HEIGHT = 1024
    THICKNESS = 3       # Espessura
    CIRCLE_RADIUS = 60   # Raio da circunferência
    
    COLOR_BLACK = (0, 0, 0, 255)

    # Cria imagem transparente
    image = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # Centro
    cx = WIDTH // 2
    cy = HEIGHT // 2

    # Horizontal
    draw.line([(0, cy), (WIDTH, cy)], fill=COLOR_BLACK, width=THICKNESS)
    # Vertical
    draw.line([(cx, 0), (cx, HEIGHT)], fill=COLOR_BLACK, width=THICKNESS)

    # bounding box = [x0, y0, x1, y1]
    draw.ellipse(
        (cx - CIRCLE_RADIUS, cy - CIRCLE_RADIUS, 
         cx + CIRCLE_RADIUS, cy + CIRCLE_RADIUS),
        outline=COLOR_BLACK, width=THICKNESS
    )

    # cos(45°) ≈ 0.707
    offset = int(CIRCLE_RADIUS * 0.707)

    # Coordenadas das pontas do X
    draw.line(
        [(cx - offset, cy - offset), (cx + offset, cy + offset)], 
        fill=COLOR_BLACK, width=THICKNESS
    )

    # Topo-Direita (TR) até Baixo-Esquerda (BL)
    draw.line(
        [(cx + offset, cy - offset), (cx - offset, cy + offset)], 
        fill=COLOR_BLACK, width=THICKNESS
    )

    # Caminho de saida: ../../assets/textures/crosshair.png
    output_dir = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "textures")
    output_path = os.path.join(output_dir, "crosshair.png")
    
    # Garantir que diretorio existe (opcional, mas bom)
    os.makedirs(output_dir, exist_ok=True)
    
    image.save(output_path, "PNG")
    print(f"Crosshair gerada em: {output_path}")

if __name__ == "__main__":
    criar_crosshair_pixel_perfect()