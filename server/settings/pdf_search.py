"""PDF Search Service using FAISS and sentence-transformers."""

import os
import logging
from pathlib import Path
from typing import List, Dict, Tuple
import numpy as np

try:
    import PyPDF2
    from sentence_transformers import SentenceTransformer
    import faiss
    import nltk
    from nltk.tokenize import sent_tokenize
    
    # Download required NLTK data
    try:
        nltk.data.find('tokenizers/punkt')
    except LookupError:
        nltk.download('punkt', quiet=True)
    
    HAS_PDF_DEPENDENCIES = True
except ImportError:
    HAS_PDF_DEPENDENCIES = False

logger = logging.getLogger(__name__)

# Path to PDF documents
PDF_DOCS_PATH = Path(__file__).resolve().parent.parent / 'media' / 'ia-docs'


class PDFSearchEngine:
    """Search engine for PDF documents using vector similarity."""
    
    def __init__(self):
        self.model = None
        self.index = None
        self.documents = []  # List of passages with metadata
        self.initialized = False
        
        if HAS_PDF_DEPENDENCIES:
            self._initialize()
    
    def _initialize(self):
        """Initialize the search engine with loaded PDFs."""
        try:
            # Load sentence transformer model
            self.model = SentenceTransformer('all-MiniLM-L6-v2')
            self._load_pdfs()
            self.initialized = True
            logger.info(f"PDF Search Engine initialized with {len(self.documents)} passages")
        except Exception as e:
            logger.error(f"Failed to initialize PDF Search Engine: {str(e)}")
            self.initialized = False
    
    def _load_pdfs(self):
        """Load and index all PDF files from media/ia-docs."""
        if not PDF_DOCS_PATH.exists():
            logger.warning(f"PDF directory not found: {PDF_DOCS_PATH}")
            return
        
        pdf_files = list(PDF_DOCS_PATH.glob('*.pdf'))
        logger.info(f"Found {len(pdf_files)} PDF files in {PDF_DOCS_PATH}")
        
        for pdf_file in pdf_files:
            try:
                self._extract_and_index_pdf(pdf_file)
            except Exception as e:
                logger.error(f"Error processing {pdf_file.name}: {str(e)}")
    
    def _extract_and_index_pdf(self, pdf_path: Path):
        """Extract text from PDF and split into passages with better chunking."""
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                
                for page_num, page in enumerate(pdf_reader.pages):
                    text = page.extract_text()
                    if not text.strip():
                        continue
                    
                    # Clean up text
                    text = text.replace('\n', ' ').replace('  ', ' ').strip()
                    
                    # Split into sentences
                    sentences = sent_tokenize(text)
                    
                    # Group sentences into larger, more coherent passages
                    # Using sliding window for better context
                    for i in range(0, len(sentences), 2):  # Step by 2 for overlapping passages
                        # Take 5-8 sentences per passage for better context
                        passage = ' '.join(sentences[i:i+7])
                        passage = passage.strip()
                        
                        # Keep substantial passages (min 100 chars for better quality)
                        if len(passage) > 100 and len(passage) < 1000:
                            self.documents.append({
                                'text': passage,
                                'source': pdf_path.name,
                                'page': page_num + 1
                            })
            
            logger.info(f"Indexed {pdf_path.name} - extracted {len(self.documents)} passages")
        except Exception as e:
            logger.error(f"Failed to extract text from {pdf_path.name}: {str(e)}")
    
    def _build_index(self):
        """Build FAISS index from documents."""
        if not self.documents or not self.model:
            return
        
        try:
            # Generate embeddings for all documents
            texts = [doc['text'] for doc in self.documents]
            embeddings = self.model.encode(texts, convert_to_numpy=True)
            
            # Create FAISS index
            dimension = embeddings.shape[1]
            self.index = faiss.IndexFlatL2(dimension)
            self.index.add(embeddings.astype(np.float32))
            
            logger.info(f"Built FAISS index with {len(self.documents)} documents")
        except Exception as e:
            logger.error(f"Failed to build FAISS index: {str(e)}")
    
    def search(self, query: str, top_k: int = 5, min_similarity: float = 0.25) -> List[Dict]:
        """
        Search for passages similar to the query.
        
        Args:
            query: The search query
            top_k: Number of top results to return
            min_similarity: Minimum similarity score to include results (0-1)
        
        Returns:
            List of matched passages with metadata and relevance scores
        """
        if not self.initialized or not self.documents or not self.model:
            return []
        
        # Build index if not already built
        if self.index is None:
            self._build_index()
        
        if self.index is None:
            return []
        
        try:
            # Encode query
            query_embedding = self.model.encode([query], convert_to_numpy=True)
            
            # Search for more results to filter by confidence
            search_k = min(top_k * 2, len(self.documents))
            distances, indices = self.index.search(
                query_embedding.astype(np.float32), 
                search_k
            )
            
            # Format results with quality filtering
            results = []
            for distance, idx in zip(distances[0], indices[0]):
                if idx < len(self.documents):
                    doc = self.documents[idx]
                    # Convert L2 distance to similarity score (0-1)
                    similarity = 1 / (1 + distance)
                    
                    # Filter by minimum similarity threshold
                    if similarity >= min_similarity:
                        results.append({
                            'text': doc['text'],
                            'source': doc['source'],
                            'page': doc['page'],
                            'similarity': float(similarity)
                        })
                    
                    # Stop once we have enough good results
                    if len(results) >= top_k:
                        break
            
            return results
        except Exception as e:
            logger.error(f"Search error: {str(e)}")
            return []


# Global instance
_pdf_search_engine = None


def get_pdf_search_engine() -> PDFSearchEngine:
    """Get or create the PDF search engine singleton."""
    global _pdf_search_engine
    if _pdf_search_engine is None:
        _pdf_search_engine = PDFSearchEngine()
    return _pdf_search_engine


def search_pdfs(query: str, top_k: int = 5) -> List[Dict]:
    """
    Convenience function to search PDFs.
    
    Args:
        query: The search query
        top_k: Number of results to return
    
    Returns:
        List of relevant passages
    """
    engine = get_pdf_search_engine()
    return engine.search(query, top_k)
