cmake_minimum_required(VERSION 3.22.1)

project("fbx_jni")

include("${CMAKE_CURRENT_LIST_DIR}/../../cmake/vexia_git_source.cmake")

vexia_prepare_git_source(
    VEXIA_UFBX_SOURCE_DIR
    VEXIA_UFBX_BINARY_DIR
    ufbx
    "https://github.com/ufbx/ufbx.git"
    "main"
)

add_library(
    FbxWrapper
    SHARED
    src/main/cpp/fbx_jni.cpp
    "${VEXIA_UFBX_SOURCE_DIR}/ufbx.c"
)

set_target_properties(
    FbxWrapper
    PROPERTIES
    C_STANDARD 99
    C_STANDARD_REQUIRED ON
    CXX_STANDARD 17
    CXX_STANDARD_REQUIRED ON
)

target_include_directories(
    FbxWrapper
    PRIVATE
    "${VEXIA_UFBX_SOURCE_DIR}"
)

target_link_libraries(
    FbxWrapper
    log
)

target_link_options(FbxWrapper PRIVATE "-Wl,-z,max-page-size=16384")
