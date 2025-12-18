from PIL import Image, ImageDraw, ImageFont
import os

def generate_banana_spritesheet():
    FILENAME = "hud_spritesheet.png"
    COLS = 9
    ROWS = 5 
    CELL_SIZE = 100  # Tamanho do quadrado para cada letra 
    FONT_SIZE = 70   # Tamanho da fonte
    
    # Cores no formato RGBA (Red, Green, Blue, Alpha)
    BG_COLOR = (0, 0, 0, 0) # Fundo Transparente
    FONT_COLOR = (0, 0, 0, 255) 

    # CONFIGURAÇÃO DA FONTE
    FONT_PATH = "arial.ttf" 

    # Dados 
    chars_to_draw = [
        'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', # Linha 0
        'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', # Linha 1
        'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', '0', # Linha 2
        '1', '2', '3', '4', '5', '6', '7', '8', '9', # Linha 3
        '.', ',', ':', '-'                                # Linha 4
    ]

    # Inicialização da Imagem
    img_width = COLS * CELL_SIZE
    img_height = ROWS * CELL_SIZE
    # Cria imagem RGBA 
    image = Image.new("RGBA", (img_width, img_height), BG_COLOR)
    draw = ImageDraw.Draw(image)

    # Carregamento da Fonte
    font = ImageFont.truetype(FONT_PATH, FONT_SIZE)

    for index, char in enumerate(chars_to_draw):
        # Cálculo da posição no grid
        row = index // COLS
        col = index % COLS

        # Posição superior esquerda da célula atual em pixels
        cell_x = col * CELL_SIZE
        cell_y = row * CELL_SIZE

        bbox = font.getbbox(char) # Esquerda, Topo, Direita, Base
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        # Calcula o ponto X, Y para começar a desenhar de modo que fique centralizado
        text_x = cell_x + (CELL_SIZE - text_width) / 2 - bbox[0]
        text_y = cell_y + (CELL_SIZE - text_height) / 2 - bbox[1]
        

        draw.text((text_x, text_y), char, font=font, fill=FONT_COLOR)

    # Salvar
    image.save(FILENAME, "PNG")

if __name__ == "__main__":
    generate_banana_spritesheet()