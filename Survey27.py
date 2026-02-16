import pygame
import numpy as np
from scipy.stats import t
from io import StringIO
import tkinter as tk  # For clipboard access

# Initialize Pygame
pygame.init()

# Screen dimensions
WIDTH, HEIGHT = 800, 600
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Statistical Calculator")

# Colors
WHITE = (255, 255, 255)
BLACK = (0, 0, 0)
GRAY = (200, 200, 200)
BLUE = (0, 0, 255)
RED = (255, 0, 0)
LIGHT_BLUE = (173, 216, 230)  # Highlight color for input box
GREEN = (0, 255, 0)

# Fonts
font = pygame.font.Font(None, 24)
title_font = pygame.font.Font(None, 36)

# Input box setup
female_box = pygame.Rect(50, 50, 350, 200)
male_box = pygame.Rect(450, 50, 350, 200)
female_text = ""
male_text = ""
active_female = False
active_male = False

# Output area
output_area = pygame.Rect(50, 300, 700, 250)
output_text = ""

# Clear button
clear_button = pygame.Rect(650, 260, 100, 30)

# Function to clean clipboard content
def clean_clipboard_content(raw_data):
    # Replace non-breaking spaces and other special characters
    cleaned_data = raw_data.replace("\t", " ").replace("\r", "").replace("\xa0", " ")
    return cleaned_data

# Function to perform manual t-test calculations
def perform_t_test(female_data, male_data):
    global output_text
    try:
        # Parse female data
        female_lines = female_data.strip().split("\n")
        female_rows = [line.split() for line in female_lines[1:]]
        female_service = [float(row[0]) for row in female_rows]
        female_study = [float(row[1]) for row in female_rows]

        # Parse male data
        male_lines = male_data.strip().split("\n")
        male_rows = [line.split() for line in male_lines[1:]]
        male_service = [float(row[0]) for row in male_rows]
        male_study = [float(row[1]) for row in male_rows]

        # Calculate means and standard deviations for Years of Service
        mean_f_service = np.mean(female_service)
        std_f_service = np.std(female_service, ddof=1)
        n_f_service = len(female_service)

        mean_m_service = np.mean(male_service)
        std_m_service = np.std(male_service, ddof=1)
        n_m_service = len(male_service)

        # Calculate t-statistic and p-value for Years of Service
        numerator_service = mean_f_service - mean_m_service
        denominator_service = np.sqrt((std_f_service**2 / n_f_service) + (std_m_service**2 / n_m_service))
        t_service = numerator_service / denominator_service

        df_service = (
            (std_f_service**2 / n_f_service + std_m_service**2 / n_m_service)**2 /
            ((std_f_service**2 / n_f_service)**2 / (n_f_service - 1) + (std_m_service**2 / n_m_service)**2 / (n_m_service - 1))
        )
        p_service = 2 * t.sf(np.abs(t_service), df=int(df_service))

        # Calculate means and standard deviations for Years Undergraduate Study
        mean_f_study = np.mean(female_study)
        std_f_study = np.std(female_study, ddof=1)
        n_f_study = len(female_study)

        mean_m_study = np.mean(male_study)
        std_m_study = np.std(male_study, ddof=1)
        n_m_study = len(male_study)

        # Calculate t-statistic and p-value for Years Undergraduate Study
        numerator_study = mean_f_study - mean_m_study
        denominator_study = np.sqrt((std_f_study**2 / n_f_study) + (std_m_study**2 / n_m_study))
        t_study = numerator_study / denominator_study

        df_study = (
            (std_f_study**2 / n_f_study + std_m_study**2 / n_m_study)**2 /
            ((std_f_study**2 / n_f_study)**2 / (n_f_study - 1) + (std_m_study**2 / n_m_study)**2 / (n_m_study - 1))
        )
        p_study = 2 * t.sf(np.abs(t_study), df=int(df_study))

        # Format results
        output_text = (
            f"Years of Service:\n"
            f"Test Statistic: {t_service:.2f}\n"
            f"P-Value: {p_service:.3f}\n"
            f"Conclusion: {'Reject' if p_service < 0.05 else 'Do not reject'} null hypothesis.\n\n"
            f"Years Undergraduate Study:\n"
            f"Test Statistic: {t_study:.2f}\n"
            f"P-Value: {p_study:.3f}\n"
            f"Conclusion: {'Reject' if p_study < 0.05 else 'Do not reject'} null hypothesis.\n"
        )
    except Exception as e:
        output_text = f"Error: {str(e)}"

# Main loop
running = True
while running:
    screen.fill(WHITE)

    # Event handling
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
        if event.type == pygame.MOUSEBUTTONDOWN:
            if female_box.collidepoint(event.pos):
                active_female = True
                active_male = False
            elif male_box.collidepoint(event.pos):
                active_male = True
                active_female = False
            elif clear_button.collidepoint(event.pos):
                # Clear all inputs and outputs
                female_text = ""
                male_text = ""
                output_text = ""
                active_female = False
                active_male = False
            else:
                active_female = False
                active_male = False
        if event.type == pygame.KEYDOWN:
            if active_female:
                if event.key == pygame.K_RETURN:
                    perform_t_test(female_text, male_text)
                    female_text = ""
                elif event.key == pygame.K_BACKSPACE:
                    female_text = female_text[:-1]
                elif event.key == pygame.K_v and pygame.key.get_mods() & pygame.KMOD_CTRL:
                    # Paste clipboard content
                    root = tk.Tk()
                    root.withdraw()
                    try:
                        female_text += clean_clipboard_content(root.clipboard_get())
                    except tk.TclError:
                        pass
                    finally:
                        root.destroy()
                else:
                    female_text += event.unicode
            elif active_male:
                if event.key == pygame.K_RETURN:
                    perform_t_test(female_text, male_text)
                    male_text = ""
                elif event.key == pygame.K_BACKSPACE:
                    male_text = male_text[:-1]
                elif event.key == pygame.K_v and pygame.key.get_mods() & pygame.KMOD_CTRL:
                    # Paste clipboard content
                    root = tk.Tk()
                    root.withdraw()
                    try:
                        male_text += clean_clipboard_content(root.clipboard_get())
                    except tk.TclError:
                        pass
                    finally:
                        root.destroy()
                else:
                    male_text += event.unicode

    # Draw female input box
    female_box_color = LIGHT_BLUE if active_female else GRAY  # Change color if active
    pygame.draw.rect(screen, female_box_color, female_box, 2)
    txt_surface = font.render(female_text, True, BLACK)  # Display text as-is
    screen.blit(txt_surface, (female_box.x + 5, female_box.y + 5))

    # Draw male input box
    male_box_color = LIGHT_BLUE if active_male else GRAY  # Change color if active
    pygame.draw.rect(screen, male_box_color, male_box, 2)
    txt_surface = font.render(male_text, True, BLACK)  # Display text as-is
    screen.blit(txt_surface, (male_box.x + 5, male_box.y + 5))

    # Draw output area
    pygame.draw.rect(screen, GRAY, output_area, 2)
    lines = output_text.split('\n')
    for i, line in enumerate(lines):
        txt_surface = font.render(line, True, BLACK)
        screen.blit(txt_surface, (output_area.x + 5, output_area.y + 5 + i * 20))

    # Draw clear button
    pygame.draw.rect(screen, GREEN, clear_button)
    clear_text = font.render("Clear", True, BLACK)
    screen.blit(clear_text, (clear_button.x + 10, clear_button.y + 5))

    # Title
    title = title_font.render("Statistical Calculator", True, BLUE)
    screen.blit(title, (WIDTH // 2 - title.get_width() // 2, 10))

    # Instructions
    instructions = font.render("Paste Female data in left box and Male data in right box, then press Enter.", True, RED)
    screen.blit(instructions, (50, 260))

    pygame.display.flip()

pygame.quit()