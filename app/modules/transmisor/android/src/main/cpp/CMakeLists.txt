cmake_minimum_required(VERSION 3.22.1)
project(transmisorlog C)

add_library(transmisorlog SHARED registro_seguro.c)
target_link_libraries(transmisorlog log dl)

# Google Play pide que las bibliotecas de 64 bits funcionen con páginas de memoria de 16 KB; el NDK 27 todavía
# alinea a 4 KB si no se le dice.
target_link_options(transmisorlog PRIVATE "-Wl,-z,max-page-size=16384")
