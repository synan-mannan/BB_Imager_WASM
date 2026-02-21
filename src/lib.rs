use wasm_bindgen::prelude::*;

const BLOCK_SIZE: usize = 512;

#[wasm_bindgen]
pub struct OmapUsbBoot {}

#[wasm_bindgen]
impl OmapUsbBoot {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {}
    }

   
   

    #[wasm_bindgen]
    pub fn block_size(&self) -> usize {
        BLOCK_SIZE
    }

    #[wasm_bindgen]
    pub fn boot_command(&self) -> Vec<u8> {
        
        0xF0030002u32.to_le_bytes().to_vec()
    }

    
    #[wasm_bindgen]
    pub fn image_length_packet(&self, length: u32) -> Vec<u8> {
        length.to_le_bytes().to_vec()
    }

    
    #[wasm_bindgen]
    pub fn raw_chunk(&self, chunk: &[u8]) -> Vec<u8> {
        let mut buffer = vec![0u8; BLOCK_SIZE];

        let copy_len = chunk.len().min(BLOCK_SIZE);
        buffer[..copy_len].copy_from_slice(&chunk[..copy_len]);

        buffer
    }
}